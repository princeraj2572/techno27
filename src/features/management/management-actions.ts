"use server";
import { connectToDatabase } from "@/lib/mongodb";
import { ManagementAssignment } from "@/features/management/managementAssignment.model";
import { User } from "@/features/users/user.model";
import { Event, IEvent } from "@/features/events/event.model";
import { AuditLog } from "@/features/management/auditLog.model";
import { getUser } from "@/features/users/user-actions";
import { requireRole, requireUser, STAFF } from "@/lib/require-role";
import { getEvent as getFestEvent } from "@/features/events/data/all-events";
import { randomBytes } from "crypto";

export async function assignEventManager(
  targetUserId: string,
  eventIds: string[],
  permissions: string[],
  expiresAt?: Date,
) {
  const performer = await requireRole(...STAFF);
  await connectToDatabase();

  const target = await User.findById(targetUserId);
  if (!target || target.role !== "EVENT_MANAGER") {
    throw new Error("Target user must have EVENT_MANAGER role");
  }

  const existing = await ManagementAssignment.findOne({ userId: targetUserId, isActive: true });
  if (existing) {
    existing.eventIds = eventIds as never;
    existing.permissions = permissions;
    if (expiresAt) existing.expiresAt = expiresAt;
    await existing.save();
    return JSON.parse(JSON.stringify(existing));
  }

  const assignment = new ManagementAssignment({
    userId: targetUserId,
    eventIds,
    permissions,
    assignedBy: performer._id,
    isActive: true,
    expiresAt,
  });
  await assignment.save();

  await new AuditLog({
    action: "EVENT_MANAGER_ASSIGNED",
    targetId: target._id,
    targetType: "User",
    performedBy: performer._id,
    metadata: { eventIds, permissions },
  }).save();

  return JSON.parse(JSON.stringify(assignment));
}

export async function revokeEventManager(assignmentId: string) {
  const performer = await requireRole(...STAFF);
  await connectToDatabase();

  const assignment = await ManagementAssignment.findByIdAndUpdate(
    assignmentId,
    { isActive: false },
    { new: true },
  );
  if (!assignment) throw new Error("Assignment not found");

  await new AuditLog({
    action: "EVENT_MANAGER_REVOKED",
    targetId: assignment.userId,
    targetType: "User",
    performedBy: performer._id,
  }).save();

  return { success: true };
}

export async function getAssignmentForUser(userId: string) {
  await requireRole(...STAFF);
  await connectToDatabase();
  const assignment = await ManagementAssignment.findOne({ userId, isActive: true })
    .populate("eventIds", "name status category")
    .lean();
  return assignment ? JSON.parse(JSON.stringify(assignment)) : null;
}

// ─── Auto-generate an EVENT_MANAGER account for an event ─────────────────
// ─── EVENT_MANAGER accounts: one manager and one faculty login per fest event (main event) ───
// Each gets every DB event of their fest event (e.g. all 7 Kalakriti competitions), nothing else.
// A faculty login is an EVENT_MANAGER with isFaculty set, so every access check applies to it as is.
// Who is acting is read from the session, never from the client.

async function requireDevAdmin() {
  const me = await getUser();
  if (!me || me.role !== "DEV_ADMIN") throw new Error("Unauthorized — DEV_ADMIN only");
  return me;
}

type EmCreds = { userId: string; fullName: string; email: string; password: string; alreadyExists: boolean };

type EmUser = { _id: unknown; fullName: string; email: string; password: string; role: string; isFaculty?: boolean };

/** The active manager (or faculty) assignment covering any of these events. */
async function findAssignment(eventIds: unknown[], faculty: boolean) {
  const assignments = await ManagementAssignment.find({ eventIds: { $in: eventIds }, isActive: true })
    .populate("userId", "fullName email password role isFaculty")
    .lean();
  for (const a of assignments) {
    const user = a.userId as unknown as EmUser | null;
    if (user?.role === "EVENT_MANAGER" && Boolean(user.isFaculty) === faculty) return { _id: a._id, user };
  }
  return null;
}

/** Ensure the fest event that `eventId` belongs to has a manager (or faculty) login assigned to all of its events. */
async function ensureFestManager(eventId: string, performerId: unknown, faculty: boolean): Promise<EmCreds & { fest: string; events: number }> {
  const event = await Event.findById(eventId).select("name mainEvent").lean<IEvent>();
  if (!event) throw new Error("Event not found");
  const fest = event.mainEvent || String(event._id);
  const siblings = event.mainEvent
    ? (await Event.find({ mainEvent: event.mainEvent }).select("_id").lean<{ _id: unknown }[]>()).map((e) => e._id)
    : [event._id];
  const festName = (event.mainEvent && getFestEvent(event.mainEvent)?.name) || (event.name as string);

  // Reuse an existing manager of any of these events and widen their access to the whole fest event.
  const existing = await findAssignment(siblings, faculty);
  if (existing) {
    const u = existing.user;
    await ManagementAssignment.updateOne({ _id: existing._id }, { $addToSet: { eventIds: { $each: siblings } } });
    return { userId: String(u._id), fullName: u.fullName, email: u.email, password: u.password, alreadyExists: true, fest, events: siblings.length };
  }

  const base = fest.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 40) || "event";
  // short login: first word of the event slug, e.g. techlab@trx.event, techlab-faculty@trx.event
  const short = (base.split("-")[0] || "event") + (faculty ? "-faculty" : "");
  let email = `${short}@trx.event`;
  if (await User.exists({ email })) email = `${short}-${randomBytes(2).toString("hex")}@trx.event`;
  // shortcut: stored in plain text like every account here; move to hashing with the rest of auth
  const password = randomBytes(6).toString("base64url");

  const emUser = await User.create({
    fullName: `${festName} ${faculty ? "Faculty" : "Manager"}`,
    email,
    password,
    role: "EVENT_MANAGER",
    isFaculty: faculty,
    mobileNumber: "0000000000",
    gender: "Other",
    emergencyContactName: "Admin",
    emergencyContactNumber: "0000000000",
  });
  await ManagementAssignment.create({
    userId: emUser._id,
    eventIds: siblings,
    permissions: ["participants.read", "checkin.manage", "reports.read"],
    assignedBy: performerId,
    isActive: true,
  });
  return { userId: String(emUser._id), fullName: emUser.fullName, email, password, alreadyExists: false, fest, events: siblings.length };
}

export async function generateEventManagerAction(eventId: string, faculty = false): Promise<EmCreds> {
  await connectToDatabase();
  const me = await requireDevAdmin();
  const r = await ensureFestManager(eventId, me._id, faculty);
  return JSON.parse(JSON.stringify({ userId: r.userId, fullName: r.fullName, email: r.email, password: r.password, alreadyExists: r.alreadyExists }));
}

// ─── Get the manager (or faculty) credentials for an event (DEV only) ─────
export async function getEventManagerForEvent(
  eventId: string,
  faculty = false,
): Promise<{ userId: string; fullName: string; email: string; password: string } | null> {
  await connectToDatabase();
  await requireDevAdmin();
  const u = (await findAssignment([eventId], faculty))?.user;
  if (!u) return null;
  return JSON.parse(JSON.stringify({ userId: String(u._id), fullName: u.fullName, email: u.email, password: u.password }));
}

// ─── One manager (or faculty) login per fest event, covering all of its competitions ───
export async function generateAllEventManagersAction(faculty = false) {
  await connectToDatabase();
  const me = await requireDevAdmin();
  const events = await Event.find().select("_id name mainEvent").lean<IEvent[]>();
  const firstOfFest = new Map<string, string>();
  for (const e of events) {
    const key = e.mainEvent || String(e._id);
    if (!firstOfFest.has(key)) firstOfFest.set(key, String(e._id));
  }
  const results: { eventId: string; name: string; status: string; email?: string; password?: string; events: number }[] = [];
  for (const eventId of firstOfFest.values()) {
    const r = await ensureFestManager(eventId, me._id, faculty);
    results.push({ eventId, name: r.fullName.replace(/ (Manager|Faculty)$/, ""), status: r.alreadyExists ? "exists" : "created", email: r.email, password: r.password, events: r.events });
  }
  return JSON.parse(JSON.stringify(results));
}

export async function getEventManagerPermissions(userId: string, eventId: string) {
  const me = await requireUser(); // a manager may only ask about themselves
  if (String(me._id) !== String(userId) && !STAFF.includes(me.role)) return { hasAccess: false, permissions: [] };
  await connectToDatabase();
  const assignment = await ManagementAssignment.findOne({
    userId,
    eventIds: eventId,
    isActive: true,
  });
  if (!assignment) return { hasAccess: false, permissions: [] };
  return { hasAccess: true, permissions: assignment.permissions };
}
