"use client";
// My teams, laid out like Browse events: one card per fest event (its name is the heading), your teams for
// its competitions inside. Team spots read as punches: filled = member, dashed = invite sent, empty = open.
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, Mail, Users } from "lucide-react";
import { getParticipatingTeams, getInvitedTeams, getCurrentUserEmailAction, checkUserExistsAction } from "@/features/teams/team-actions";
import { answerInvite, cancelInvite as cancelInviteRequest, deleteTeam, inviteTeammate, leaveTeam, removeTeammate } from "@/features/teams/team-ui-actions";
import { ALL_EVENTS } from "@/features/events/data/all-events";
import AppShell from "@/components/layout/app-shell";
import { display } from "@/components/indie";
import { CARD_UI, INSET } from "@/components/indie/gold-poster";

type Member = { fullName: string; email: string; role: string };
type PendingInvite = { _id: string; inviteeEmail: string };
type Team = {
  _id: string;
  leader: string;
  members: Member[];
  size: number;
  event?: { _id: string; name: string; mainEvent?: string };
  pendingInvites?: PendingInvite[];
};
type Invite = {
  _id: string;
  inviterEmail: string;
  status: string;
  team?: {
    leader?: { fullName?: string; email?: string };
    event?: { name?: string };
    members: { fullName: string; email: string }[];
  };
};

const PRESS = "transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]";
const PRIMARY = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border-[3px] border-[#1c1812] bg-[#0f6b63] px-5 text-sm font-extrabold uppercase text-white shadow-[0_3px_0_#1c1812] disabled:opacity-50 ${PRESS}`;
const SECONDARY = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border-2 border-[#1c1812] bg-white px-4 text-sm font-extrabold text-[#1c1812] hover:bg-[#fff1c2] disabled:opacity-50 ${PRESS}`;
const QUIET = "min-h-11 px-1 text-sm font-bold underline-offset-4 hover:underline disabled:opacity-50";
const OFFLINE = "We couldn't reach the server. Check your internet and try again.";

function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onCancel }: {
  open: boolean; title: string; description: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <div role="alertdialog" aria-modal="true" aria-label={title} className={`${CARD_UI} relative w-full max-w-sm space-y-3 p-5`}>
        <h2 className={`text-2xl text-[#1c1812] ${display.className}`}>{title}</h2>
        <p className="text-sm leading-relaxed text-black/70">{description}</p>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button onClick={onCancel} autoFocus className={SECONDARY}>Keep it</button>
          <button onClick={onConfirm} className={`inline-flex min-h-11 items-center rounded-full border-2 border-[#1c1812] bg-[#c8421f] px-4 text-sm font-extrabold text-white ${PRESS}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/** Team spots as punches: filled = member, dashed = invite sent, empty = open. */
function Spots({ members, pending, size }: { members: number; pending: number; size: number }) {
  return (
    <span className="flex flex-wrap gap-1" aria-hidden>
      {Array.from({ length: size }, (_, i) => (
        <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 ${i < members ? "border-[#1c1812] bg-[#0f6b63]" : i < members + pending ? "border-dashed border-[#1c1812] bg-[#fff1c2]" : "border-[#1c1812]/40 bg-transparent"}`} />
      ))}
    </span>
  );
}

function TeamRow({ team, title, currentEmail, onGone, onChanged }: {
  team: Team; title: string; currentEmail: string; onGone: (id: string) => void; onChanged: () => void;
}) {
  const [members, setMembers] = useState<Member[]>(team.members);
  const [pending, setPending] = useState<PendingInvite[]>(team.pendingInvites ?? []);
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<string | null>(null); // the invitee's name once their account is found
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<string | null>(null); // which action is running
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | "delete" | "leave" | { remove: Member }>(null);

  const isLeader = team.leader === currentEmail;
  const solo = team.size <= 1;
  const open = team.size - members.length - pending.length;
  const eventName = team.event?.name ?? "this event";

  async function lookUp(val: string) {
    setEmail(val); setFound(null); setNote(null);
    if (!/^\S+@\S+\.\S+$/.test(val.trim())) return;
    setChecking(true);
    try {
      const { exists, fullName } = await checkUserExistsAction(val.trim());
      if (exists) setFound(fullName ?? val.trim());
      else setNote({ ok: false, text: "No account uses this email. Your teammate needs to sign up first." });
    } catch { /* keep quiet while typing */ } finally { setChecking(false); }
  }

  async function invite() {
    if (!found) return;
    setBusy("invite"); setNote(null);
    try {
      const res = await inviteTeammate(team._id, email.trim());
      if (!res.ok) { setNote({ ok: false, text: res.error }); return; }
      setPending((p) => [...p, { _id: res.data.inviteId, inviteeEmail: email.trim() }]);
      setNote({ ok: true, text: `Invite sent to ${found}. They'll see it in My teams.` });
      setEmail(""); setFound(null);
      onChanged();
    } catch {
      setNote({ ok: false, text: OFFLINE });
    } finally { setBusy(null); }
  }

  async function cancelInvite(id: string) {
    setBusy(id); setNote(null);
    try {
      const res = await cancelInviteRequest(id);
      if (res.ok) setPending((p) => p.filter((i) => i._id !== id));
      else setNote({ ok: false, text: res.error });
    } catch { setNote({ ok: false, text: OFFLINE }); }
    finally { setBusy(null); }
  }

  async function confirmed() {
    const c = confirm;
    setConfirm(null);
    if (!c) return;
    setBusy(typeof c === "string" ? c : c.remove.email); setNote(null);
    try {
      const res = c === "delete" ? await deleteTeam(team._id) : c === "leave" ? await leaveTeam(team._id) : await removeTeammate(team._id, c.remove.email);
      if (!res.ok) { setNote({ ok: false, text: res.error }); return; }
      if (typeof c === "string") onGone(team._id);
      else setMembers((m) => m.filter((x) => x.email !== c.remove.email));
    } catch {
      setNote({ ok: false, text: OFFLINE });
    } finally { setBusy(null); }
  }

  return (
    <li className="px-5 py-4">
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === "delete" ? (solo ? "Unregister?" : "Delete this team?") : confirm === "leave" ? "Leave this team?" : "Remove teammate?"}
        description={
          confirm === "delete" ? (solo ? `You'll be unregistered from ${eventName}.` : `Your team for ${eventName} is deleted, its members are unregistered and open invites are cancelled.`)
          : confirm === "leave" ? `You'll leave the team for ${eventName}. The leader can invite you again.`
          : confirm ? `${confirm.remove.fullName} leaves the team for ${eventName}. You can invite them again later.` : ""
        }
        confirmLabel={confirm === "delete" ? (solo ? "Unregister" : "Delete team") : confirm === "leave" ? "Leave team" : "Remove"}
        onConfirm={confirmed}
        onCancel={() => setConfirm(null)}
      />

      {/* the competition and where the team stands */}
      <div className="flex items-start gap-3">
        <h3 className="min-w-0 flex-1 text-lg font-bold text-[#1c1812]">{title}</h3>
        {solo && <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#d9f2df] px-2.5 py-0.5 text-xs font-bold text-[#0d3d1a]"><CheckCircle2 className="h-3.5 w-3.5" /> Registered</span>}
      </div>
      {solo ? (
        <p className="mt-0.5 text-sm text-black/60">Solo event</p>
      ) : (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-black/60">
          <Spots members={members.length} pending={pending.length} size={team.size} />
          <span>{members.length} of {team.size} members, {isLeader ? "you lead" : `led by ${members.find((m) => m.email === team.leader)?.fullName ?? team.leader}`}</span>
        </p>
      )}

      {!solo && (
        <ul className="mt-3 space-y-1">
          {members.map((m) => {
            const lead = m.email === team.leader;
            return (
              <li key={m.email} className="flex min-h-11 items-center gap-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-[#1c1812] font-bold ${lead ? "bg-[#f5c928]" : "bg-[#f3e8cf]"} text-[#1c1812]`}>{m.fullName[0]?.toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-[#1c1812]">
                    {m.fullName}{m.email === currentEmail && <span className="font-normal text-black/50"> (you)</span>}
                  </span>
                  <span className="block truncate text-xs text-black/55">
                    {lead ? "Leader, " : ""}{m.role === "EXTERNAL_USER" ? "external participant" : "OPJU"}
                  </span>
                </span>
                {isLeader && !lead && (
                  <button onClick={() => setConfirm({ remove: m })} disabled={busy === m.email} className={`${QUIET} text-black/55`}>
                    {busy === m.email ? "Removing…" : "Remove"}
                  </button>
                )}
              </li>
            );
          })}
          {pending.map((inv) => (
            <li key={inv._id} className="flex min-h-11 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-dashed border-[#1c1812] bg-[#fff1c2]"><Clock className="h-4 w-4 text-[#1c1812]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-[#1c1812]">{inv.inviteeEmail}</span>
                <span className="block text-xs text-black/55">Invite sent, waiting for a reply</span>
              </span>
              {isLeader && (
                <button onClick={() => cancelInvite(inv._id)} disabled={busy === inv._id} className={`${QUIET} text-black/55`}>
                  {busy === inv._id ? "Cancelling…" : "Cancel"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* invite: one box for the open spots */}
      {!solo && isLeader && open > 0 && (
        <form onSubmit={(e) => { e.preventDefault(); invite(); }} className={`${INSET} mt-3 p-3`}>
          <label htmlFor={`invite-${team._id}`} className="mb-1.5 block text-sm font-bold text-[#1c1812]">
            Invite a teammate <span className="font-normal text-black/55">({open} spot{open > 1 ? "s" : ""} open)</span>
          </label>
          <div className="flex gap-2">
            <input
              id={`invite-${team._id}`}
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="Their account email"
              value={email}
              onChange={(e) => lookUp(e.target.value)}
              className="min-h-11 w-full min-w-0 flex-1 rounded-full border-2 border-[#1c1812] bg-white px-4 text-base text-[#1c1812] outline-none focus-visible:ring-4 focus-visible:ring-[#f5c928]"
            />
            <button type="submit" disabled={!found || busy === "invite"} className={PRIMARY}>{busy === "invite" ? "Sending…" : "Send"}</button>
          </div>
          <p className="mt-1.5 min-h-5 text-sm" aria-live="polite">
            {checking ? <span className="text-black/55">Looking up…</span>
              : found ? <span className="font-semibold text-[#0d3d1a]">Found {found}. Press Send to invite them.</span>
              : null}
          </p>
        </form>
      )}
      {!solo && open <= 0 && (
        <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-[#0d3d1a]"><CheckCircle2 className="h-4 w-4" /> Every spot is taken{pending.length ? " or invited" : ""}.</p>
      )}

      {note && <p role="status" className={`mt-2 text-sm font-semibold ${note.ok ? "text-[#0d3d1a]" : "text-[#a1001a]"}`}>{note.text}</p>}

      {/* leaving: quiet, set apart from the team */}
      <div className="mt-2 flex justify-end">
        <button onClick={() => setConfirm(isLeader ? "delete" : "leave")} disabled={busy === "delete" || busy === "leave"} className={`${QUIET} text-[#a33517]`}>
          {busy === "delete" || busy === "leave" ? "Working…" : isLeader ? (solo ? "Unregister" : "Delete team") : "Leave team"}
        </button>
      </div>
    </li>
  );
}

function InviteRow({ invite, onDone }: { invite: Invite; onDone: () => void }) {
  const [busy, setBusy] = useState<"accept" | "reject" | null>(null);
  const [err, setErr] = useState("");
  async function answer(a: "accept" | "reject") {
    setBusy(a); setErr("");
    try {
      const res = await answerInvite(invite._id, a === "accept");
      if (res.ok) onDone(); else setErr(res.error);
    } catch { setErr(OFFLINE); }
    finally { setBusy(null); }
  }
  const n = invite.team?.members?.length ?? 0;
  return (
    <li className="px-5 py-4">
      <p className="text-lg font-bold text-[#1c1812]">{invite.team?.event?.name ?? "An event"}</p>
      <p className="text-sm text-black/60">{invite.team?.leader?.fullName ?? invite.inviterEmail} invited you. {n} member{n === 1 ? "" : "s"} so far.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => answer("accept")} disabled={busy !== null} className={PRIMARY}>{busy === "accept" ? "Joining…" : "Join team"}</button>
        <button onClick={() => answer("reject")} disabled={busy !== null} className={SECONDARY}>{busy === "reject" ? "Declining…" : "Decline"}</button>
      </div>
      {err && <p role="status" className="mt-2 text-sm font-semibold text-[#a1001a]">{err}</p>}
    </li>
  );
}

function Skeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-16">
      <div className="h-10 w-40 animate-pulse rounded-xl bg-[#1c1812]/15" />
      {[1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-[#1c1812]/10" />)}
    </div>
  );
}

export default function TeamDetailsPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <TeamDetailsContent />
    </Suspense>
  );
}

function TeamDetailsContent() {
  const eventFilter = useSearchParams().get("event");
  const [teams, setTeams] = useState<Team[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [currentEmail, setCurrentEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  async function reload() {
    const [t, i] = await Promise.all([getParticipatingTeams(), getInvitedTeams()]);
    setTeams(t); setInvites(i);
  }

  useEffect(() => {
    Promise.all([getCurrentUserEmailAction(), reload()])
      .then(([email]) => setCurrentEmail(email))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton />;

  const pendingInvites = invites.filter((i) => i.status === "PENDING");
  const visible = eventFilter ? teams.filter((t) => t.event?._id === eventFilter) : teams;
  const filteredEvent = eventFilter ? (visible[0]?.event?.name ?? null) : null;

  // group by fest event, in website order; hand-made events without a fest stand alone at the end
  const fests = [
    ...ALL_EVENTS.map((f) => ({ key: f.slug, name: f.name, hasPage: true, teams: visible.filter((t) => t.event?.mainEvent === f.slug) })),
    ...visible.filter((t) => !ALL_EVENTS.some((f) => f.slug === t.event?.mainEvent)).map((t) => ({ key: t._id, name: t.event?.name ?? "Event", hasPage: false, teams: [t] })),
  ].filter((g) => g.teams.length);
  const shortName = (t: Team, fest: string) => {
    const n = t.event?.name ?? "Event";
    return n.startsWith(fest + ": ") ? n.slice(fest.length + 2) : n;
  };

  const crumbs = filteredEvent
    ? [{ label: "Home", href: "/" }, { label: "Dashboard", href: "/dashboard" }, { label: "My teams", href: "/team-details" }, { label: filteredEvent }]
    : [{ label: "Home", href: "/" }, { label: "Dashboard", href: "/dashboard" }, { label: "My teams" }];

  return (
    <AppShell
      title={filteredEvent ?? "My teams"}
      sub={filteredEvent ? "Your team for this event" : "Invite teammates and answer invitations."}
      icon={<Users className="h-6 w-6" />}
      crumbs={crumbs}
      back={filteredEvent ? { href: "/team-details", label: "Back to all teams" } : { href: "/dashboard", label: "Back to dashboard" }}
      width="max-w-3xl"
    >
      {failed && (
        <p role="status" className="rounded-2xl border-[3px] border-[#1c1812] bg-[#ffd0d0] px-4 py-3 font-semibold text-[#6b0010]">Couldn&apos;t load your teams. Refresh to try again.</p>
      )}

      {!filteredEvent && pendingInvites.length > 0 && (
        <section className={`${CARD_UI} overflow-hidden border-[#1c1812] bg-[#fff6cc]`}>
          <header className="flex items-center gap-2 border-b-2 border-dashed border-black/15 px-5 pb-3 pt-4">
            <Mail className="h-5 w-5 text-[#1c1812]" />
            <h2 className={`flex-1 text-2xl text-[#1c1812] ${display.className}`}>Invitations</h2>
            <span className="rounded-full bg-[#1c1812] px-2.5 py-0.5 text-sm font-bold text-[#f3e8cf]">{pendingInvites.length}</span>
          </header>
          <ul className="divide-y divide-black/10">
            {pendingInvites.map((inv) => <InviteRow key={inv._id} invite={inv} onDone={() => reload().catch(() => setFailed(true))} />)}
          </ul>
        </section>
      )}

      {fests.length === 0 && !failed ? (
        <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/30 bg-white/60 px-6 py-12 text-center">
          <Users className="mx-auto mb-3 h-9 w-9 text-[#1c1812]/60" />
          <p className="text-lg font-bold text-[#1c1812]">{filteredEvent ? "You're not in a team for this event." : "You're not in any team yet."}</p>
          <p className="mt-1 text-sm text-black/60">Register for an event and your team appears here, ready for you to invite teammates.</p>
          <Link href="/events-selection" className={`${PRIMARY} mt-4`}>Browse events <ArrowRight className="h-4 w-4" /></Link>
        </div>
      ) : (
        fests.map((f) => (
          <section key={f.key} className={`${CARD_UI} overflow-hidden`}>
            <header className="border-b-2 border-dashed border-black/15 px-5 pb-2 pt-4">
              <h2 className={`text-2xl text-[#1c1812] ${display.className}`}>{f.name}</h2>
              <p className="mt-1 text-sm text-black/60">
                {f.teams.length === 1 ? "1 competition" : `${f.teams.length} competitions`} you&apos;re in
              </p>
              {f.hasPage && (
                <Link href={`/events/${f.key}?from=teams`} className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-bold text-[#0f6b63] underline-offset-4 hover:underline">
                  Rules and details <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </header>
            <ul className="divide-y divide-black/10">
              {f.teams.map((t) => (
                <TeamRow
                  key={t._id}
                  team={t}
                  title={shortName(t, f.name) === f.name ? (t.size > 1 ? "Your team" : "Your entry") : shortName(t, f.name)}
                  currentEmail={currentEmail}
                  onGone={(id) => setTeams((prev) => prev.filter((x) => x._id !== id))}
                  onChanged={() => reload().catch(() => {})}
                />
              ))}
            </ul>
          </section>
        ))
      )}

      {!filteredEvent && fests.length > 0 && (
        <Link href="/events-selection" className={`${SECONDARY} self-start`}>Add more events <ArrowRight className="h-4 w-4" /></Link>
      )}
    </AppShell>
  );
}
