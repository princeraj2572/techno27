"use server";
import { connectToDatabase } from "@/lib/mongodb";
import { Transaction, ITransaction } from "@/features/payments/transaction.model";
import { User, IUser } from "@/features/users/user.model";
import { AuditLog } from "@/features/management/auditLog.model";
import { requireRole, requireSelfOrStaff, STAFF } from "@/lib/require-role";
import { literalRegex } from "@/lib/search";
import { duesFor, loadDues, syncClearance } from "@/features/payments/dues";
import { sendNoticeEmail } from "@/lib/mailer";

// ─── Submit a transaction ID (external user) ──────────────────────────────
export async function addTransactionIdAction(
  transactionId: string,
  userEmail: string,
  currentPayAmount: number,
): Promise<ITransaction> {
  await requireSelfOrStaff(userEmail); // participants file payments only for themselves
  await connectToDatabase();
  const newTx = new Transaction({
    transactionId,
    userEmail,
    currentPayAmount,
    amountAtAdmin: 0,
    acknowledgementByAdmin: false,
    clearanceApproval: false,
  });
  const saved = await newTx.save();
  return JSON.parse(JSON.stringify(saved));
}

// ─── DEV_ADMIN: manually record + immediately acknowledge a payment ────────
export async function recordPaymentAction(
  transactionId: string,
  userEmail: string,
  amountReceived: number,
): Promise<{ success: boolean; cleared?: boolean }> {
  const performer = await requireRole("DEV_ADMIN");
  await connectToDatabase();

  const existing = await Transaction.findOne({ transactionId });
  if (existing) throw new Error("Transaction ID already exists");

  await Transaction.create({
    transactionId,
    userEmail,
    currentPayAmount: amountReceived,
    amountAtAdmin: amountReceived,
    acknowledgementByAdmin: true,
    clearanceApproval: false,
  });

  const d = (await syncClearance([userEmail])).get(userEmail);
  const cleared = d?.cleared ?? false;
  if (d) await emailPaymentConfirmed(userEmail, amountReceived, d);

  await new AuditLog({ action: "PAYMENT_RECORDED", targetType: "Transaction", performedBy: performer._id, metadata: { transactionId, userEmail, amount: amountReceived, cleared } }).save();
  return { success: true, cleared };
}

// ─── Payment summary for a single external user ───────────────────────────
export interface IEventFeeRow {
  eventId: string;
  name: string;
  isIndividual: boolean; // teamSize == 1
  fee: number;
}

export interface IPaymentSummary {
  payableAmount: number;
  individualCount: number;
  teamCount: number;
  eventRows: IEventFeeRow[];
  transactions: (ITransaction & { createdAt: Date })[];
  acknowledgedAmount: number;
  payClearance: boolean;
  remaining: number;
  overpaid: number; // paid more than they now owe (e.g. left an event after paying)
}

/** What one participant owes and has paid. External participants pay for every event they're in (led or not). */
export async function getPaymentSummaryForUser(
  email: string,
): Promise<IPaymentSummary> {
  await requireSelfOrStaff(email);
  await connectToDatabase();
  const [d, transactions] = await Promise.all([
    duesFor(email),
    Transaction.find({ userEmail: email }).sort({ createdAt: -1 }).lean<ITransaction[]>(),
  ]);
  return {
    payableAmount: d.payable,
    individualCount: d.individualCount,
    teamCount: d.teamCount,
    eventRows: d.eventRows,
    transactions: JSON.parse(JSON.stringify(transactions)),
    acknowledgedAmount: d.acknowledged,
    payClearance: d.cleared,
    remaining: d.remaining,
    overpaid: d.overpaid,
  };
}

/** Email the participant that a payment was confirmed, with what's left (if anything). */
async function emailPaymentConfirmed(email: string, amount: number, d: { remaining: number; cleared: boolean }) {
  await sendNoticeEmail(email, {
    subject: d.cleared ? "Payment complete" : "Payment received",
    heading: d.cleared ? "You're fully paid" : `We received ₹${amount}`,
    lines: d.cleared
      ? [`We confirmed your payment of ₹${amount}. Your registration fee is fully paid.`]
      : [`We confirmed your payment of ₹${amount}.`, `₹${d.remaining} is still due for the events you've registered for.`],
    button: { label: "See your payment", path: "/dashboard/payment" },
  });
}

// ─── Acknowledge a transaction (DEV_ADMIN only) ───────────────────────────
export async function acknowledgeTransactionAction(
  transactionId: string,
  amountReceived: number,
): Promise<{ success: boolean; cleared?: boolean }> {
  const performer = await requireRole("DEV_ADMIN");
  await connectToDatabase();

  const tx = await Transaction.findOne({ transactionId });
  if (!tx) throw new Error("Transaction not found");

  tx.amountAtAdmin = amountReceived;
  tx.acknowledgementByAdmin = true;
  await tx.save();

  const d = (await syncClearance([tx.userEmail])).get(tx.userEmail);
  const cleared = d?.cleared ?? false;
  if (d) await emailPaymentConfirmed(tx.userEmail, amountReceived, d);

  await new AuditLog({ action: "PAYMENT_CONFIRMED", targetId: tx._id, targetType: "Transaction", performedBy: performer._id, metadata: { transactionId, userEmail: tx.userEmail, amount: amountReceived, cleared } }).save();
  return { success: true, cleared };
}

// ─── Full payment data for admin views ────────────────────────────────────
export interface IPaymentData {
  fullName: string;
  email: string;
  mobileNumber: string;
  eventNames: string;
  individualSchemaCount: number;
  teamSchemaCount: number;
  payableAmount: number;
  numberOfTransactions: number;
  acknowledgedTransactions: number;
  acknowledgedAmount: number;
  payClearance: boolean;
  transactions: Array<{
    transactionId: string;
    currentPayAmount: number;
    amountAtAdmin: number;
    acknowledgementByAdmin: boolean;
    clearanceApproval: boolean;
    createdAt: Date;
  }>;
}

export async function getPaymentData(
  page: number = 1,
  limit: number = 25,
  search: string = "",
): Promise<{ rows: IPaymentData[]; total: number }> {
  await requireRole(...STAFF);
  await connectToDatabase();

  const filter: Record<string, unknown> = {
    role: "EXTERNAL_USER",
    $expr: { $gte: [{ $size: "$teams" }, 1] },
  };
  // search by name, email, participant ID, or a transaction ID they submitted (matched literally)
  const term = search.trim().slice(0, 100);
  if (term) {
    const rx = literalRegex(term);
    const txEmails = await Transaction.distinct("userEmail", { transactionId: rx });
    filter.$or = [{ fullName: rx }, { email: rx }, { participantId: rx }, { email: { $in: txEmails } }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<IUser[]>(),
    User.countDocuments(filter),
  ]);

  // same rule as the participant's own page: every event they're in, led or not
  const emails = users.map((u) => u.email);
  const [dues, txs] = await Promise.all([
    loadDues(emails),
    Transaction.find({ userEmail: { $in: emails } }).sort({ createdAt: -1 }).lean<ITransaction[]>(),
  ]);
  const results = users.map((user) => {
    const d = dues.get(user.email)!;
    const mine = JSON.parse(JSON.stringify(txs.filter((t) => t.userEmail === user.email)));
    return {
      fullName: user.fullName,
      email: user.email,
      mobileNumber: user.mobileNumber || "",
      eventNames: d.eventRows.map((r) => r.name).join(", "),
      individualSchemaCount: d.individualCount,
      teamSchemaCount: d.teamCount,
      payableAmount: d.payable,
      numberOfTransactions: mine.length,
      acknowledgedTransactions: mine.filter((t: ITransaction) => t.acknowledgementByAdmin).length,
      acknowledgedAmount: d.acknowledged,
      payClearance: d.cleared,
      transactions: mine,
    };
  });

  return { rows: JSON.parse(JSON.stringify(results)), total };
}

// Global cleared/pending counts (across ALL external participants, not just the current page), from the
// stored clearanceApproval flag. syncClearance (dues.ts) keeps that flag true to what each person owes now:
// it runs after payments are confirmed and whenever someone joins or leaves an event.
export async function getPaymentStatusCounts(): Promise<{ cleared: number; pending: number }> {
  await requireRole(...STAFF);
  await connectToDatabase();
  const [clearedEmails, pendingEmails] = await Promise.all([
    Transaction.distinct("userEmail", { clearanceApproval: true }),
    Transaction.distinct("userEmail", { clearanceApproval: false }),
  ]);
  const clearedSet = new Set(clearedEmails);
  const pending = pendingEmails.filter((e: string) => !clearedSet.has(e)).length;
  return { cleared: clearedSet.size, pending };
}
