"use server";

import { UserError } from "@/lib/user-error";
import { connectToDatabase } from "@/lib/mongodb";
import { Invitation } from "@/features/teams/invitation.model";
import { Team } from "@/features/teams/team.model";
import { User } from "@/features/users/user.model";
import { getUser } from "@/features/users/user-actions";
import { getParticipatingEventsCountAction } from "@/features/events/event-actions";
import { hasEventCap, MAX_FEST_EVENTS } from "@/features/events/data/seed-events";
import { canRegister } from "@/features/events/status-ui";
import { Event } from "@/features/events/event.model";
import { syncClearance } from "@/features/payments/dues";
import { sendNoticeEmail } from "@/lib/mailer";

/** Joining a team registers you for its event, so it follows the event's registration status. */
async function assertRegistrationOpen(eventId: unknown) {
  const event = await Event.findById(eventId).select("name status").lean<{ name: string; status: string }>();
  if (!event) throw new UserError("This event no longer exists.");
  if (!canRegister(event.status)) throw new UserError(`Registration for "${event.name}" is not open, so teams can't change right now.`);
}

export async function sendTeamInviteAction({
  teamId,
  inviteeEmail,
}: {
  teamId: string;
  inviteeEmail: string;
}) {
  await connectToDatabase();

  const user = await getUser();
  if (!user) throw new UserError("Please sign in again.");

  const team = await Team.findById(teamId);
  if (!team) throw new UserError("This team no longer exists. Refresh the page.");
  if (team.leader !== user.email) throw new UserError("Only the team leader can send invites");
  if (team.members.length >= team.size) throw new UserError("This team is already full.");
  await assertRegistrationOpen(team.event);

  // check the person before inviting, so an invite can always be accepted
  const email = String(inviteeEmail ?? "").trim().toLowerCase();
  if (!email) throw new UserError("Enter your teammate's email.");
  if (email === user.email.toLowerCase()) throw new UserError("You're already in this team.");
  const invitee = await User.findOne({ email }).select("fullName email").lean<{ fullName: string; email: string }>();
  if (!invitee) throw new UserError(`No account uses ${email}. Ask them to sign up first, then invite them.`);
  if (team.members.includes(email)) throw new UserError(`${invitee.fullName} is already in this team.`);
  if (await Team.exists({ event: team.event, $or: [{ leader: email }, { members: email }] })) {
    throw new UserError(`${invitee.fullName} is already registered for this event in another team.`);
  }
  if (await Invitation.exists({ teamId: team._id, inviteeEmail: email, status: "PENDING" })) {
    throw new UserError(`You've already invited ${invitee.fullName}. They need to accept it from their dashboard.`);
  }

  const newInvite = new Invitation({
    teamId: team._id,
    inviterEmail: user.email,
    inviteeEmail: email,
    status: "PENDING",
  });
  const savedInvite = await newInvite.save();

  team.invites.push(savedInvite._id);
  await team.save();

  const event = await Event.findById(team.event).select("name").lean<{ name: string }>();
  await sendNoticeEmail(email, {
    subject: "You're invited to a team",
    heading: `${user.fullName} invited you to their ${event?.name ?? "event"} team`,
    lines: [`Accept the invite from your dashboard to join the team for ${event?.name ?? "this event"}.`, "Invites can only be accepted while registration for the event is open."],
    button: { label: "See your invites", path: "/dashboard" },
  });

  return JSON.parse(JSON.stringify({ success: true, invite: savedInvite }));
}

export async function cancelInviteAction(inviteId: string) {
  await connectToDatabase();

  const user = await getUser();
  if (!user) throw new UserError("Please sign in again.");

  const invite = await Invitation.findById(inviteId);
  if (!invite) throw new UserError("This invite no longer exists. Refresh the page.");

  const team = await Team.findById(invite.teamId);
  if (!team) throw new UserError("This team no longer exists. Refresh the page.");

  if (team.leader !== user.email) {
    throw new UserError("Only the team leader can cancel invites");
  }

  invite.status = "CANCELED";
  await invite.save();

  return { success: true };
}

export async function acceptInviteAction(inviteId: string) {
  await connectToDatabase();

  const user = await getUser();
  if (!user) throw new UserError("Please sign in again.");

  const invite = await Invitation.findById(inviteId);
  if (!invite) throw new UserError("This invite no longer exists. Refresh the page.");

  if (invite.inviteeEmail.toLowerCase() !== user.email.toLowerCase()) {
    throw new UserError("This invite was sent to someone else.");
  }

  const team = await Team.findById(invite.teamId);
  if (!team) throw new UserError("This team no longer exists. Refresh the page.");

  if (team.members.includes(invite.inviteeEmail)) {
    throw new UserError("You're already in this team.");
  }
  await assertRegistrationOpen(team.event);
  if (team.members.length >= team.size) throw new UserError("This team is already full.");

  const inviteeUser = await User.findOne({ email: invite.inviteeEmail });
  if (!inviteeUser) throw new UserError("Please sign in again.");

  const userEvents = await Promise.all(
    inviteeUser.teams.map(async (teamId: string) => {
      const t = await Team.findById(teamId);
      return t?.event.toString();
    }),
  );

  if (userEvents.some((event) => event === team.event.toString())) {
    throw new UserError("You have already registered for this event.");
  }

  const mainEventsCount = await getParticipatingEventsCountAction(
    userEvents.filter(Boolean) as string[],
    team.event.toString(),
  );

  if (
    hasEventCap(inviteeUser.role) &&
    (mainEventsCount.eventCount > MAX_FEST_EVENTS ||
      (mainEventsCount.eventCount === MAX_FEST_EVENTS && !mainEventsCount.isNewEventIncluded))
  ) {
    throw new UserError(`You can join at most ${MAX_FEST_EVENTS} fest events.`);
  }

  // add only if there is still room, in one step, so two people accepting at once can't overfill the team
  const joined = await Team.updateOne(
    { _id: team._id, members: { $ne: invite.inviteeEmail }, $expr: { $lt: [{ $size: "$members" }, "$size"] } },
    { $push: { members: invite.inviteeEmail } },
  );
  if (joined.modifiedCount !== 1) throw new UserError("This team is already full.");

  inviteeUser.teams = [...inviteeUser.teams, team._id];
  await inviteeUser.save();

  invite.status = "ACCEPTED";
  await invite.save();
  await syncClearance([invite.inviteeEmail]); // joining adds to what they owe

  return { success: true };
}

export async function rejectInviteAction(inviteId: string) {
  await connectToDatabase();

  const user = await getUser();
  if (!user) throw new UserError("Please sign in again.");

  const invite = await Invitation.findById(inviteId);
  if (!invite) throw new UserError("This invite no longer exists. Refresh the page.");

  if (invite.inviteeEmail.toLowerCase() !== user.email.toLowerCase()) {
    throw new UserError("This invite was sent to someone else.");
  }

  invite.status = "REJECTED";
  await invite.save();

  return { success: true };
}
