"use server";
import { Types } from "mongoose";

import { unstable_noStore as noStore } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { Event, IEvent } from "@/features/events/event.model";
import { ITeam, Team } from "@/features/teams/team.model";
import { IUser, User } from "@/features/users/user.model";
import { Invitation } from "@/features/teams/invitation.model";
import { AuditLog } from "@/features/management/auditLog.model";
import { hasEventCap, MAX_FEST_EVENTS } from "@/features/events/data/seed-events";
import { getUser } from "@/features/users/user-actions";
import { requireRole, requireSelfOrStaff, STAFF } from "@/lib/require-role";
import { CheckIn } from "@/features/checkin/checkIn.model";
import { duesFor, syncClearance } from "@/features/payments/dues";
import { sendNoticeEmail } from "@/lib/mailer";
import { timingSafeEqual } from "crypto";
import { UserError } from "@/lib/user-error";
import { ALL_STATUSES, canRegister } from "@/features/events/status-ui";

export async function getAllEventsAction() {
  await connectToDatabase();
  const allEvents = await Event.find().lean<IEvent[]>();
  return JSON.parse(JSON.stringify(allEvents));
}

export async function getEventsWithRegistrationCountsAction() {
  await requireRole(...STAFF);
  await connectToDatabase();

  const events = await Event.find().lean<IEvent[]>();
  const allTeams = await Team.find().select("event members").lean<{ event: unknown; members: string[] }[]>();

  const teamsByEvent = new Map<string, string[][]>();
  for (const team of allTeams) {
    const key = String(team.event);
    if (!teamsByEvent.has(key)) teamsByEvent.set(key, []);
    teamsByEvent.get(key)!.push(team.members);
  }

  const allEmails = [...new Set(allTeams.flatMap((t) => t.members))];
  const users = await User.find({ email: { $in: allEmails } }).select("email role").lean<{ email: string; role: string }[]>();
  const roleByEmail = new Map(users.map((u) => [u.email, u.role]));

  const eventsWithCounts = events.map((event) => {
    const memberLists = teamsByEvent.get(String(event._id)) ?? [];
    const uniqueEmails = [...new Set(memberLists.flat())];
    const teamCount = memberLists.length;
    const participantCount = uniqueEmails.length;
    const internalCount = uniqueEmails.filter((e) => roleByEmail.get(e) === "INTERNAL_USER").length;
    const externalCount = uniqueEmails.filter((e) => roleByEmail.get(e) === "EXTERNAL_USER").length;
    return { ...event, teamCount, participantCount, internalCount, externalCount };
  });

  const totalParticipants = allEmails.length;
  const totalInternal = users.filter((u) => u.role === "INTERNAL_USER").length;
  const totalExternal = users.filter((u) => u.role === "EXTERNAL_USER").length;
  const totalTeams = allTeams.length;

  return JSON.parse(JSON.stringify({ eventsWithCounts, totalParticipants, totalInternal, totalExternal, totalTeams }));
}

// Unique people registered for one website event (its own DB event + any sub-events), split OPJU / external.
export async function getEventRegistrationCountsAction(slug: string) {
  noStore();
  const zero = { total: 0 };
  try {
    await connectToDatabase();
    const ids = (await Event.find({ mainEvent: slug }).select("_id").lean<{ _id: unknown }[]>()).map((e) => e._id);
    if (!ids.length) return zero;
    const teams = await Team.find({ event: { $in: ids } }).select("members").lean<{ members: string[] }[]>();
    // unique people across all of this fest event's competitions (team members included)
    return { total: new Set(teams.flatMap((t) => t.members)).size };
  } catch {
    return zero; // DB unreachable: show zeros rather than break the public page
  }
}

export async function getEventByIdAction(eventId: string) {
  await requireRole(...STAFF);
  await connectToDatabase();
  const event = await Event.findById(eventId).lean<IEvent>();
  if (!event) return null;
  const registeredCount = await Team.countDocuments({ event: eventId });
  return JSON.parse(JSON.stringify({ ...event, registeredCount }));
}

export async function getRegisteredEventsAction(userEmail?: string) {
  if (userEmail) await requireSelfOrStaff(userEmail); // someone else's list: staff only
  await connectToDatabase();
  const resolvedEmail = userEmail ?? (await getUser())?.email;
  if (!resolvedEmail) throw new Error("User not found");

  const user = await User.findOne({ email: resolvedEmail }).lean<IUser>();
  if (!user) return [];

  const eventDocs = [];
  for (const teamId of user.teams) {
    const team = await Team.findById(teamId).lean<ITeam>();
    if (team) {
      const event = await Event.findById(team.event).lean<IEvent>();
      if (event) eventDocs.push(event);
    }
  }
  return JSON.parse(JSON.stringify(eventDocs));
}

export async function getPendingInvitesAction() {
  await connectToDatabase();
  const user = await getUser();
  if (!user) throw new Error("User not found");

  const invitations = await Invitation.find({ inviteeEmail: user.email });
  const eventIds: string[] = [];
  for (const inv of invitations) {
    const team = await Team.findById(inv.teamId);
    if (team) eventIds.push(team.event.toString());
  }
  return JSON.parse(JSON.stringify({ invites: eventIds }));
}

async function registerEvents(data: { eventIds: string[] }) {
  await connectToDatabase();
  const user = await getUser();
  if (!user) throw new UserError("Please sign in again.");

  const existingUser = await User.findOne({ email: user.email });
  if (!existingUser) throw new UserError("Please sign in again.");

  data = { eventIds: [...new Set(data.eventIds)].filter((id) => Types.ObjectId.isValid(id)) };
  if (!data.eventIds.length) throw new UserError("Pick at least one event");
  // Already in a team for one of these events (as leader or member)?
  const dup = await Team.findOne({ event: { $in: data.eventIds }, $or: [{ leader: existingUser.email }, { members: existingUser.email }] }).select("event").lean<{ event: Types.ObjectId }>();
  if (dup) {
    const name = (await Event.findById(dup.event).select("name").lean<IEvent>())?.name ?? "this event";
    throw new UserError(`You are already registered for "${name}".`);
  }

  const events = await Event.find({ _id: { $in: data.eventIds } });
  const eventsById = new Map(events.map((e) => [e._id.toString(), e]));

  for (const eventId of data.eventIds) {
    const event = eventsById.get(eventId);
    if (!event) throw new UserError("An event in your cart no longer exists. Refresh the page and try again.");

    if (!canRegister(event.status)) {
      throw new UserError(`Registration for "${event.name}" is closed right now. Remove it from your cart to register the rest.`);
    }
  }

  const eventsWithCap = events.filter((e) => e.maxParticipants);
  const teamCounts = await Promise.all(
    eventsWithCap.map((e) => Team.countDocuments({ event: e._id })),
  );
  eventsWithCap.forEach((event, i) => {
    const approxParticipants = teamCounts[i] * event.teamSize;
    if (approxParticipants >= event.maxParticipants!) {
      throw new UserError(`"${event.name}" is full. Remove it from your cart to register the rest.`);
    }
  });

  const userTeams = await Team.find({ _id: { $in: existingUser.teams } }).select("event");
  const userEvents = userTeams.map((team) => team.event.toString());

  const allEventsArray = [...userEvents, ...data.eventIds];
  const mainEventsCount = await getParticipatingEventsCountAction(allEventsArray);

  if (hasEventCap(existingUser.role) && mainEventsCount.eventCount > MAX_FEST_EVENTS) {
    throw new UserError(`You can join at most ${MAX_FEST_EVENTS} fest events.`);
  }

  const newTeams = await Team.insertMany(
    data.eventIds.map((eventId) => {
      const event = eventsById.get(eventId)!;
      return {
        leader: existingUser.email,
        members: [existingUser.email],
        event: event._id,
        size: event.teamSize,
        invites: [],
      };
    }),
  );
  existingUser.teams.push(...newTeams.map((t) => t._id));

  await existingUser.save();
  await syncClearance([existingUser.email]); // registering adds to what they owe
  return { success: true as const };
}

/** Register the signed-in participant for the events in their cart. Returns the reason instead of throwing:
 *  production hides thrown server-action messages, and these are written for the participant. */
export async function submitEventsAction(data: { eventIds: string[] }): Promise<{ success: true } | { success: false; error: string }> {
  try {
    return await registerEvents(data);
  } catch (e) {
    if (e instanceof UserError) return { success: false, error: e.message };
    console.error("Event registration failed:", e);
    return { success: false, error: "Registration failed. Please try again." };
  }
}

/** How many different fest events these DB events belong to; and whether `newEventId`'s fest event is already among them. */
export async function getParticipatingEventsCountAction(eventIds: string[], newEventId?: string) {
  await connectToDatabase();
  const ids = [...new Set([...eventIds, ...(newEventId ? [newEventId] : [])])].filter((id) => Types.ObjectId.isValid(id));
  const rows = await Event.find({ _id: { $in: ids } }).select("mainEvent").lean<{ _id: Types.ObjectId; mainEvent?: string }[]>();
  // Events without a mainEvent (created by hand) count as their own fest event.
  const fest = new Map(rows.map((r) => [String(r._id), r.mainEvent || String(r._id)]));
  const main = new Set(eventIds.map((id) => fest.get(id)).filter(Boolean));
  return { eventCount: main.size, isNewEventIncluded: newEventId ? main.has(fest.get(newEventId)) : false };
}

// ===================== DEV_ADMIN ONLY =====================

// Changing an event's status opens or shuts registration for real people, so it needs the dev admin's password again.
// Returns the dev admin; throws (and logs the attempt) on an unknown status or a wrong password.
async function requireDevPassword(status: string, password: string, targetId?: string) {
  const performer = await requireRole("DEV_ADMIN");
  if (!ALL_STATUSES.some((d) => d.status === status)) throw new Error("Unknown status.");
  await connectToDatabase();
  // shortcut: passwords are stored in plain text like the login compares them; switch with the rest of auth
  const me = await User.findById(performer._id).select("password").lean<{ password?: string }>();
  const a = Buffer.from(String(password ?? "")), b = Buffer.from(String(me?.password ?? ""));
  if (!a.length || a.length !== b.length || !timingSafeEqual(a, b)) {
    await new AuditLog({ action: "EVENT_STATUS_CHANGE_DENIED", targetId, targetType: "Event", performedBy: performer._id, metadata: { status, reason: "wrong password", all: !targetId } }).save();
    throw new Error("Wrong password. Status not changed.");
  }
  return performer;
}

export async function updateEventStatusAction(
  eventId: string,
  status: IEvent["status"],
  password: string,
) {
  const performer = await requireDevPassword(status, password, eventId);
  const event = await Event.findByIdAndUpdate(eventId, { status }, { new: true });
  if (!event) throw new Error("Event not found");

  await new AuditLog({
    action: "EVENT_STATUS_CHANGE",
    targetId: event._id,
    targetType: "Event",
    performedBy: performer._id,
    metadata: { status, name: event.name },
  }).save();

  return JSON.parse(JSON.stringify(event));
}

// Sets every event to one status at once (e.g. open or close all registration). Same password check.
export async function updateAllEventsStatusAction(status: IEvent["status"], password: string) {
  const performer = await requireDevPassword(status, password);
  const changing = await Event.find({ status: { $ne: status } }).select("name").lean<{ name: string }[]>();
  if (!changing.length) return { changed: 0 };
  await Event.updateMany({ status: { $ne: status } }, { status });
  await new AuditLog({
    action: "EVENT_STATUS_CHANGE_ALL",
    targetType: "Event",
    performedBy: performer._id,
    metadata: { status, count: changing.length, names: changing.map((e) => e.name) },
  }).save();
  return { changed: changing.length };
}

export async function updateEventFeesAction(
  eventId: string,
  fees: { internalFee?: number; externalFee?: number; prizeMoney?: number; maxParticipants?: number; reason?: string },
) {
  const performer = await requireRole("DEV_ADMIN");
  await connectToDatabase();
  const event = await Event.findById(eventId);
  if (!event) throw new Error("Event not found");

  const historyEntry = {
    internalFee: fees.internalFee ?? event.internalFee,
    externalFee: fees.externalFee ?? event.externalFee,
    changedBy: performer._id,
    changedAt: new Date(),
    reason: fees.reason,
  };

  await Event.findByIdAndUpdate(eventId, {
    ...(fees.internalFee !== undefined && { internalFee: fees.internalFee }),
    ...(fees.externalFee !== undefined && { externalFee: fees.externalFee }),
    ...(fees.prizeMoney !== undefined && { prizeMoney: fees.prizeMoney }),
    ...(fees.maxParticipants !== undefined && { maxParticipants: fees.maxParticipants }),
    $push: { feeHistory: historyEntry },
  });

  await new AuditLog({
    action: "EVENT_FEES_CHANGE",
    targetId: event._id,
    targetType: "Event",
    performedBy: performer._id,
    reason: fees.reason,
    metadata: { name: event.name, internalFee: fees.internalFee, externalFee: fees.externalFee, prizeMoney: fees.prizeMoney, maxParticipants: fees.maxParticipants },
  }).save();

  return { success: true };
}

/** Sets the same status on every event of one fest (e.g. all 6 Drobotics competitions). */
export async function setFestStatusAction(mainEvent: string, status: IEvent["status"]) {
  const performer = await requireRole("DEV_ADMIN");
  if (!mainEvent) throw new Error("Missing fest");
  await connectToDatabase();
  const events = await Event.find({ mainEvent }).select("_id name").lean<{ _id: Types.ObjectId; name: string }[]>();
  if (!events.length) throw new Error("No events found for this fest");
  await Event.updateMany({ mainEvent }, { status });
  await AuditLog.insertMany(events.map((e) => ({
    action: "EVENT_STATUS_CHANGE",
    targetId: e._id,
    targetType: "Event",
    performedBy: performer._id,
    metadata: { status, name: e.name, fest: mainEvent },
  })));
  return { updated: events.length };
}

// ===================== PARTICIPANT: cart + unregister =====================

/** The signed-in participant's registrations (one per team they are in) and their event cap. */
export async function getMyRegistrationsAction() {
  noStore();
  const me = await getUser();
  if (!me) return { role: "", maxFestEvents: null as number | null, paid: 0, owed: 0, registrations: [] as { eventId: string; teamId: string; isLeader: boolean; members: number }[] };
  await connectToDatabase();
  const teams = await Team.find({ $or: [{ leader: me.email }, { members: me.email }] })
    .select("event leader members")
    .lean<{ _id: Types.ObjectId; event: Types.ObjectId; leader: string; members: string[] }[]>();
  return {
    role: me.role,
    maxFestEvents: hasEventCap(me.role) ? MAX_FEST_EVENTS : null,
    // external participants: confirmed payments and what they owe, for the warning before leaving an event
    ...(me.role === "EXTERNAL_USER" ? await duesFor(me.email).then((d) => ({ paid: d.acknowledged, owed: d.payable })) : { paid: 0, owed: 0 }),
    registrations: teams.map((t) => ({ eventId: String(t.event), teamId: String(t._id), isLeader: t.leader === me.email, members: t.members.length })),
  };
}

/** Leave an event. A leader's team is removed (its members are unregistered too); a member just leaves.
 *  Not allowed once the event is live/over or after the participant has been checked in. */
export async function unregisterFromEventAction(eventId: string) {
  const me = await getUser();
  if (!me) return { ok: false, error: "Please sign in again." };
  if (!Types.ObjectId.isValid(eventId)) return { ok: false, error: "Event not found." };
  await connectToDatabase();

  const event = await Event.findById(eventId).select("name status").lean<IEvent>();
  if (!event) return { ok: false, error: "Event not found." };
  if (["EVENT_LIVE", "COMPLETED"].includes(event.status)) return { ok: false, error: `"${event.name}" has already started; you can't unregister now.` };

  const team = await Team.findOne({ event: eventId, $or: [{ leader: me.email }, { members: me.email }] });
  if (!team) return { ok: false, error: "You are not registered for this event." };
  if (await CheckIn.exists({ eventId, userId: me._id })) return { ok: false, error: "You are already checked in for this event." };

  const others = team.members.filter((m: string) => m !== me.email);
  let newLeader: string | undefined;
  if (team.leader === me.email && others.length === 0) {
    // alone in the team: the team goes
    await User.updateOne({ email: me.email }, { $pull: { teams: team._id } });
    await Invitation.deleteMany({ teamId: team._id });
    await Team.deleteOne({ _id: team._id });
  } else {
    // a leader with teammates hands the lead to the next member, so the team keeps its registration
    if (team.leader === me.email) newLeader = others[0];
    await Team.updateOne({ _id: team._id }, { $pull: { members: me.email }, ...(newLeader ? { $set: { leader: newLeader } } : {}) });
    await User.updateOne({ email: me.email }, { $pull: { teams: team._id } });
    if (newLeader) {
      await sendNoticeEmail(newLeader, {
        subject: "You now lead your team",
        heading: `You now lead your ${event.name} team`,
        lines: [`${me.fullName} left the team for ${event.name}, so you are now its leader.`, "You can invite teammates and manage the team from My teams."],
        button: { label: "Open My teams", path: "/team-details" },
      });
    }
  }
  const d = (await syncClearance([me.email])).get(me.email); // leaving lowers what they owe
  return { ok: true, newLeader, overpaid: d?.overpaid ?? 0 };
}
