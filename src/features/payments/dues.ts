// What each participant owes, from one rule used everywhere (participant page, payment lists, exports):
// every EXTERNAL participant pays for each event they take part in, whether they lead the team or are
// a member. OPJU participants pay nothing. Server-only helper (no "use server": not callable from the browser).
import { connectToDatabase } from "@/lib/mongodb";
import { Event } from "@/features/events/event.model";
import { Team } from "@/features/teams/team.model";
import { User } from "@/features/users/user.model";
import { Transaction } from "@/features/payments/transaction.model";
import { SOLO_FEE_1, TEAM_FEE, calculatePayAmount } from "@/features/payments/payment-constants";

export type DueRow = { eventId: string; name: string; isIndividual: boolean; fee: number };
export type Dues = {
  email: string;
  payable: number;        // what they owe in total
  acknowledged: number;   // what the team has confirmed receiving
  remaining: number;      // still to pay
  overpaid: number;       // paid more than they now owe (e.g. left an event after paying)
  cleared: boolean;       // fully paid for everything they're in
  individualCount: number;
  teamCount: number;
  eventRows: DueRow[];
};

const empty = (email: string): Dues => ({ email, payable: 0, acknowledged: 0, remaining: 0, overpaid: 0, cleared: false, individualCount: 0, teamCount: 0, eventRows: [] });

/** Dues for many people at once (a handful of queries, not one per person). */
export async function loadDues(emails: string[]): Promise<Map<string, Dues>> {
  await connectToDatabase();
  const out = new Map(emails.map((e) => [e, empty(e)]));
  const externals = (await User.find({ email: { $in: emails }, role: "EXTERNAL_USER" }).select("email").lean<{ email: string }[]>()).map((u) => u.email);
  if (!externals.length) return out;

  const [teams, txs] = await Promise.all([
    Team.find({ $or: [{ leader: { $in: externals } }, { members: { $in: externals } }] }).select("event leader members").lean<{ event: unknown; leader: string; members: string[] }[]>(),
    Transaction.find({ userEmail: { $in: externals } }).select("userEmail amountAtAdmin acknowledgementByAdmin").lean<{ userEmail: string; amountAtAdmin?: number; acknowledgementByAdmin?: boolean }[]>(),
  ]);
  const events = new Map(
    (await Event.find({ _id: { $in: [...new Set(teams.map((t) => String(t.event)))] } }).select("name teamSize").lean<{ _id: unknown; name: string; teamSize?: number }[]>())
      .map((e) => [String(e._id), e]),
  );

  for (const email of externals) {
    const d = out.get(email)!;
    const seen = new Set<string>(); // one fee per event even if listed twice
    for (const t of teams) {
      if (t.leader !== email && !t.members.includes(email)) continue;
      const ev = events.get(String(t.event));
      if (!ev || seen.has(String(t.event))) continue;
      seen.add(String(t.event));
      const isIndividual = (ev.teamSize ?? 1) === 1;
      if (isIndividual) d.individualCount++; else d.teamCount++;
      d.eventRows.push({ eventId: String(t.event), name: ev.name, isIndividual, fee: isIndividual ? SOLO_FEE_1 : TEAM_FEE });
    }
    d.payable = calculatePayAmount(d.individualCount, d.teamCount);
    d.acknowledged = txs.filter((x) => x.userEmail === email && x.acknowledgementByAdmin).reduce((n, x) => n + (x.amountAtAdmin ?? 0), 0);
    d.remaining = Math.max(d.payable - d.acknowledged, 0);
    d.overpaid = Math.max(d.acknowledged - d.payable, 0);
    d.cleared = d.payable > 0 && d.acknowledged >= d.payable;
  }
  return out;
}

export async function duesFor(email: string): Promise<Dues> {
  return (await loadDues([email])).get(email) ?? empty(email);
}

/**
 * Keep each person's stored "cleared" flag true to what they owe right now. Call it after anything that
 * changes what someone owes or has paid (joining or leaving an event, a team change, a confirmed payment),
 * so payment lists don't keep showing someone as cleared after they join more events.
 */
export async function syncClearance(emails: string[]): Promise<Map<string, Dues>> {
  const dues = await loadDues([...new Set(emails.filter(Boolean))]);
  await Promise.all([...dues.values()].map((d) =>
    Transaction.updateMany({ userEmail: d.email, clearanceApproval: { $ne: d.cleared } }, { clearanceApproval: d.cleared }),
  ));
  return dues;
}
