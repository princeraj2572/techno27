// Audit-log entries as plain sentences, for the dev overview ("Recent changes") and the Logs page.
// Server-only helper (no "use server": it is not an action anyone can call).
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { AuditLog } from "@/features/management/auditLog.model";
import { User } from "@/features/users/user.model";
import { Event } from "@/features/events/event.model";

export const STATUS_WORD: Record<string, string> = {
  REGISTRATION_OPEN: "open", REGISTRATION_CLOSED: "closed", TEMPORARILY_CLOSED: "paused", EVENT_LIVE: "live",
  COMPLETED: "completed", CANCELLED: "cancelled", DRAFT: "draft", UPCOMING: "upcoming",
};
const ROLE_WORD: Record<string, string> = {
  DEV_ADMIN: "developer admin", MANAGEMENT_ADMIN: "management admin", EVENT_MANAGER: "event manager",
  INTERNAL_USER: "OPJU participant", EXTERNAL_USER: "external participant",
};

/** Filter choices for the Logs page: label -> stored action names. */
export const ACTIVITY_KINDS: Record<string, { label: string; actions: string[] }> = {
  status: { label: "Event status", actions: ["EVENT_STATUS_CHANGE"] },
  fees: { label: "Fees & prizes", actions: ["EVENT_FEES_CHANGE"] },
  payments: { label: "Payments", actions: ["PAYMENT_CONFIRMED", "PAYMENT_RECORDED"] },
  roles: { label: "Roles", actions: ["ROLE_CHANGE"] },
  managers: { label: "Event managers", actions: ["EVENT_MANAGER_ASSIGNED", "EVENT_MANAGER_REVOKED"] },
};

export type Activity = { id: string; when: string; who: string; text: string; reason?: string };

type RawLog = {
  _id: Types.ObjectId; action: string; targetId?: Types.ObjectId; targetType?: string; reason?: string;
  timestamp?: Date; performedBy?: { fullName?: string; email?: string } | null; metadata?: Record<string, unknown>;
};

const rupees = (n: unknown) => `₹${Number(n ?? 0).toLocaleString("en-IN")}`;

function sentence(log: RawLog, target: string): string {
  const m = log.metadata ?? {};
  const name = (m.name as string) || target;
  switch (log.action) {
    case "EVENT_STATUS_CHANGE": return `set ${name} to ${STATUS_WORD[m.status as string] ?? String(m.status).toLowerCase()}`;
    case "EVENT_FEES_CHANGE": return `changed fees or prize for ${name}`;
    case "PAYMENT_CONFIRMED": return `confirmed ${rupees(m.amount)} from ${m.userEmail}${m.cleared ? " (fully paid)" : ""}`;
    case "PAYMENT_RECORDED": return `recorded ${rupees(m.amount)} from ${m.userEmail}${m.cleared ? " (fully paid)" : ""}`;
    case "ROLE_CHANGE": return `made ${target} ${ROLE_WORD[m.newRole as string] ?? m.newRole}`;
    case "EVENT_MANAGER_ASSIGNED": {
      const n = Array.isArray(m.eventIds) ? m.eventIds.length : 0;
      return `gave ${target} access to ${n} event${n === 1 ? "" : "s"}`;
    }
    case "EVENT_MANAGER_REVOKED": return `removed ${target}'s event access`;
    default: return log.action.toLowerCase().replace(/_/g, " ");
  }
}

/** Newest first. `actions` narrows to some kinds, `who` to one performer, `since` to a start date. */
export async function loadActivity(opts: { limit: number; skip?: number; actions?: string[]; who?: string; since?: Date }) {
  await connectToDatabase();
  const q: Record<string, unknown> = {};
  if (opts.actions?.length) q.action = { $in: opts.actions };
  if (opts.who && Types.ObjectId.isValid(opts.who)) q.performedBy = new Types.ObjectId(opts.who);
  if (opts.since) q.timestamp = { $gte: opts.since };
  const [logs, total] = await Promise.all([
    AuditLog.find(q).sort({ timestamp: -1 }).skip(opts.skip ?? 0).limit(opts.limit)
      .populate("performedBy", "fullName email").lean<RawLog[]>(),
    AuditLog.countDocuments(q),
  ]);
  // name the people a change was about (role changes, manager access)
  // name the people and events a change was about (older entries only stored the id)
  const ids = (type: string) => logs.filter((l) => l.targetType === type && l.targetId).map((l) => l.targetId!);
  const [people, events] = await Promise.all([
    User.find({ _id: { $in: ids("User") } }).select("fullName").lean<{ _id: Types.ObjectId; fullName: string }[]>(),
    Event.find({ _id: { $in: ids("Event") } }).select("name").lean<{ _id: Types.ObjectId; name: string }[]>(),
  ]);
  const names = new Map([...people.map((u) => [String(u._id), u.fullName] as const), ...events.map((e) => [String(e._id), e.name] as const)]);
  const items: Activity[] = logs.map((l) => ({
    id: String(l._id),
    when: (l.timestamp ?? new Date(0)).toISOString(),
    who: l.performedBy?.fullName ?? l.performedBy?.email ?? "Someone",
    text: sentence(l, names.get(String(l.targetId)) ?? (l.targetType === "Event" ? "an event" : "a user")),
    reason: l.reason,
  }));
  return { items, total };
}

/** "just now", "5 min ago", "3 hr ago", "2 days ago", then the date. */
export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hr ago`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} day${Math.round(s / 86400) === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
