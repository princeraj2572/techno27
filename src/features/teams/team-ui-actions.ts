"use server";
// The My teams page calls these instead of the team/invite actions directly. Production hides messages thrown
// from server actions, so these return the reason (a UserError, written for the participant) instead.
// The actions themselves still throw, which the load-test routes rely on.
import { UserError } from "@/lib/user-error";
import { deleteTeamAction, leaveTeamAction, removeTeamMemberAction } from "@/features/teams/team-actions";
import { acceptInviteAction, cancelInviteAction, rejectInviteAction, sendTeamInviteAction } from "@/features/teams/invite-actions";

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(what: string, fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error(`${what} failed:`, e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function inviteTeammate(teamId: string, email: string): Promise<Result<{ inviteId: string }>> {
  return run("Invite", async () => ({ inviteId: String((await sendTeamInviteAction({ teamId, inviteeEmail: email })).invite._id) }));
}
export async function cancelInvite(inviteId: string) { return run("Cancel invite", async () => { await cancelInviteAction(inviteId); return null; }); }
export async function answerInvite(inviteId: string, accept: boolean) {
  return run(accept ? "Accept invite" : "Decline invite", async () => { await (accept ? acceptInviteAction : rejectInviteAction)(inviteId); return null; });
}
export async function removeTeammate(teamId: string, email: string) { return run("Remove member", async () => { await removeTeamMemberAction(teamId, email); return null; }); }
export async function leaveTeam(teamId: string) { return run("Leave team", async () => { await leaveTeamAction(teamId); return null; }); }
export async function deleteTeam(teamId: string) { return run("Delete team", async () => { await deleteTeamAction(teamId); return null; }); }
