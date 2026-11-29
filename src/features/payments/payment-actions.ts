"use server";
import { connectToDatabase } from "@/lib/mongodb";
import { Event, IEvent } from "@/features/events/event.model";
import { Team, ITeam } from "@/features/teams/team.model";
import { Transaction, ITransaction } from "@/features/payments/transaction.model";
import { User, IUser } from "@/features/users/user.model";
import { SOLO_FEE_1, TEAM_FEE, calculatePayAmount } from "@/features/payments/payment-constants";
import { AuditLog } from "@/features/management/auditLog.model";
import { requireRole, requireSelfOrStaff, STAFF } from "@/lib/require-role";
import { literalRegex } from "@/lib/search";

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

  const summary = await getPaymentSummaryForUser(userEmail);
  let cleared = false;
  if (summary.acknowledgedAmount >= summary.payableAmount && summary.payableAmount > 0) {
    await Transaction.updateMany({ userEmail }, { clearanceApproval: true });
    cleared = true;
  }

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
}

export async function getPaymentSummaryForUser(
  email: string,
): Promise<IPaymentSummary> {
  await requireSelfOrStaff(email);
  await connectToDatabase();

  // Teams the user leads
  const teams = await Team.find({ leader: email }).lean<ITeam[]>();

  const eventRows: IEventFeeRow[] = [];
  let individualCount = 0;
  let teamCount = 0;

  for (const team of teams) {
    const event = await Event.findById(team.event).select("name teamSize").lean<IEvent>();
    if (!event) continue;
    const isIndividual = (event.teamSize ?? 1) === 1;
    if (isIndividual) individualCount++;
    else teamCount++;
    eventRows.push({
      eventId: String(event._id),
      name: event.name as string,
      isIndividual,
      fee: isIndividual ? SOLO_FEE_1 : TEAM_FEE,
    });
  }

  const payableAmount = calculatePayAmount(individualCount, teamCount);

  const transactions = await Transaction.find({ userEmail: email })
    .sort({ createdAt: -1 })
    .lean<ITransaction[]>();

  const serialized = JSON.parse(JSON.stringify(transactions)) as (ITransaction & { createdAt: Date })[];

  const acknowledgedAmount = serialized.reduce(
    (acc, t) => acc + (t.acknowledgementByAdmin ? t.amountAtAdmin : 0),
    0,
  );
  const payClearance = acknowledgedAmount >= payableAmount && payableAmount > 0;
  const remaining    = Math.max(payableAmount - acknowledgedAmount, 0);

  return {
    payableAmount,
    individualCount,
    teamCount,
    eventRows,
    transactions: serialized,
    acknowledgedAmount,
    payClearance,
    remaining,
  };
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

  // Check if user's total acknowledged amount now covers payable
  const summary = await getPaymentSummaryForUser(tx.userEmail);
  const newAcknowledged = summary.acknowledgedAmount;

  let cleared = false;
  if (newAcknowledged >= summary.payableAmount && summary.payableAmount > 0) {
    // Mark all transactions for this user as cleared
    await Transaction.updateMany(
      { userEmail: tx.userEmail },
      { clearanceApproval: true },
    );
    cleared = true;
  }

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

  const results = await Promise.all(
    users.map(async (user) => {
      const { email, fullName } = user;

      const teams = await Team.find({ leader: email }).lean<ITeam[]>();
      if (teams.length === 0) return null;

      let individualCount = 0;
      let teamCount = 0;
      const eventNames: string[] = [];

      for (const team of teams) {
        const event = await Event.findById(team.event).select("name teamSize").lean<IEvent>();
        if (!event) continue;
        const isIndividual = (event.teamSize ?? 1) === 1;
        if (isIndividual) individualCount++;
        else teamCount++;
        if (!eventNames.includes(event.name as string)) {
          eventNames.push(event.name as string);
        }
      }

      const payableAmount = calculatePayAmount(individualCount, teamCount);

      const txs = await Transaction.find({ userEmail: email })
        .sort({ createdAt: -1 })
        .lean<ITransaction[]>();

      const serializedTxs = JSON.parse(JSON.stringify(txs));
      const acknowledgedAmount = serializedTxs.reduce(
        (acc: number, t: ITransaction) => acc + (t.acknowledgementByAdmin ? t.amountAtAdmin : 0),
        0,
      );
      const payClearance = acknowledgedAmount >= payableAmount && payableAmount > 0;

      return {
        fullName,
        email,
        mobileNumber: user.mobileNumber || "",
        eventNames: eventNames.join(", "),
        individualSchemaCount: individualCount,
        teamSchemaCount: teamCount,
        payableAmount,
        numberOfTransactions: txs.length,
        acknowledgedTransactions: serializedTxs.filter((t: ITransaction) => t.acknowledgementByAdmin).length,
        acknowledgedAmount,
        payClearance,
        transactions: serializedTxs,
      };
    }),
  );

  return { rows: JSON.parse(JSON.stringify(results.filter((r) => r !== null))), total };
}

// Global cleared/pending counts (across ALL external participants, not just
// the current page) based on the stored clearanceApproval flag, which the
// same acknowledge/record actions above keep in sync with payClearance.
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
