// Data for the developer overview: what needs attention, one row per fest, and health.
// Server-only helper (no "use server"); the page checks the role before calling it.
import mongoose, { Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Event } from "@/features/events/event.model";
import { Team } from "@/features/teams/team.model";
import { User } from "@/features/users/user.model";
import { Transaction } from "@/features/payments/transaction.model";
import { HelpQuery } from "@/features/helpdesk/help-query.model";
import { ManagementAssignment } from "@/features/management/managementAssignment.model";
import { ALL_EVENTS } from "@/features/events/data/all-events";

export type BoardEvent = { id: string; name: string; status: string; registered: number; max: number };
export type FestRow = { key: string; name: string; status: string; registered: number; events: BoardEvent[] };
export type Need = { key: string; count: number; title: string; detail: string; since?: string; href: string };

const FEST_ORDER = ALL_EVENTS.map((e) => e.slug);
const festName = (slug: string) => ALL_EVENTS.find((e) => e.slug === slug)?.name;

/** Start of today in India (the fest's time zone), as a UTC Date. */
function startOfTodayIST(now = new Date()) {
  const ist = new Date(now.getTime() + 330 * 60_000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 330 * 60_000);
}

/** `area` picks which dashboard the "needs you" links open, and what it may see (payments are dev-only). */
export async function loadDevOverview(area: "dev" | "admin" = "dev") {
  const base = area === "dev" ? "/dev" : "/admin";
  await connectToDatabase();
  const [events, teamCounts, assignments, pendingTx, oldestTx, openHelp, oldestHelp, signupsToday] = await Promise.all([
    Event.find().select("name status mainEvent maxParticipants teamSize").lean<{ _id: Types.ObjectId; name: string; status: string; mainEvent?: string; maxParticipants?: number; teamSize?: number }[]>(),
    Team.aggregate<{ _id: Types.ObjectId; n: number }>([{ $group: { _id: "$event", n: { $sum: 1 } } }]),
    ManagementAssignment.find({ isActive: true }).select("eventIds userId").populate("userId", "isFaculty").lean<{ eventIds: Types.ObjectId[]; userId: { isFaculty?: boolean } | null }[]>(),
    Transaction.countDocuments({ acknowledgementByAdmin: false }),
    Transaction.findOne({ acknowledgementByAdmin: false }).sort({ createdAt: 1 }).select("createdAt").lean<{ createdAt: Date }>(),
    HelpQuery.countDocuments({ status: "OPEN" }),
    HelpQuery.findOne({ status: "OPEN" }).sort({ createdAt: 1 }).select("createdAt").lean<{ createdAt: Date }>(),
    User.countDocuments({ role: { $in: ["INTERNAL_USER", "EXTERNAL_USER"] }, createdAt: { $gte: startOfTodayIST() } }),
  ]);

  const registered = new Map(teamCounts.map((t) => [String(t._id), t.n]));
  const managed = new Set(assignments.filter((a) => !a.userId?.isFaculty).flatMap((a) => a.eventIds.map(String)));

  // one row per fest, in website order; a fest's status is shared by its events, or "MIXED"
  const byFest = new Map<string, BoardEvent[]>();
  for (const e of events) {
    const key = e.mainEvent || String(e._id);
    const list = byFest.get(key) ?? [];
    list.push({ id: String(e._id), name: e.name, status: e.status, registered: registered.get(String(e._id)) ?? 0, max: e.maxParticipants ?? 0 });
    byFest.set(key, list);
  }
  const rank = (k: string) => { const i = FEST_ORDER.indexOf(k); return i < 0 ? 1e9 : i; };
  const fests: FestRow[] = [...byFest.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([key, evs]) => ({
      key,
      name: festName(key) ?? evs[0].name.split(":")[0],
      status: evs.every((e) => e.status === evs[0].status) ? evs[0].status : "MIXED",
      registered: evs.reduce((n, e) => n + e.registered, 0),
      events: evs,
    }));

  const unmanaged = fests.filter((f) => f.events.some((e) => !managed.has(e.id)));
  // the limit counts people; registrations are teams (same rule as registration: teams x team size)
  const nearlyFull = events.filter((e) => (e.maxParticipants ?? 0) > 0 && ((registered.get(String(e._id)) ?? 0) * (e.teamSize ?? 1)) / e.maxParticipants! >= 0.9);

  const needs: Need[] = [
    { key: "payments", count: pendingTx, title: `${pendingTx} payment${pendingTx === 1 ? "" : "s"} to confirm`, detail: "", since: oldestTx?.createdAt.toISOString(), href: "/dev/payments" },
    { key: "help", count: openHelp, title: `${openHelp} help question${openHelp === 1 ? "" : "s"} open`, detail: "", since: oldestHelp?.createdAt.toISOString(), href: `${base}/helpdesk` },
    { key: "managers", count: unmanaged.length, title: `${unmanaged.length} fest${unmanaged.length === 1 ? "" : "s"} without a manager`, detail: unmanaged.slice(0, 3).map((f) => f.name).join(", ") + (unmanaged.length > 3 ? ` and ${unmanaged.length - 3} more` : ""), href: area === "dev" ? "/dev/management" : "/admin/event-managers" },
    { key: "full", count: nearlyFull.length, title: `${nearlyFull.length} event${nearlyFull.length === 1 ? "" : "s"} almost full`, detail: nearlyFull.slice(0, 3).map((e) => e.name).join(", "), href: `${base}/events` },
  ].filter((n) => n.count > 0 && (area === "dev" || n.key !== "payments"));

  return {
    needs,
    fests,
    signupsToday,
    dbConnected: mongoose.connection.readyState === 1,
  };
}
