"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { TicketTitle } from "@/components/indie/gold-poster";
import { User, CalendarDays, UsersRound, Zap, Shield, Trash2, UserMinus, Send, Plus, Crown } from "lucide-react";
import { notify } from "@/lib/notify";

const ROLE_OPTIONS = [
  "DEV_ADMIN", "MANAGEMENT_ADMIN", "EVENT_MANAGER", "INTERNAL_USER", "EXTERNAL_USER",
] as const;

const ROLE_CHIP: Record<string, string> = {
  DEV_ADMIN:        "bg-[#f9dcd5]    text-[#a1001a]    border-[#a1001a]/30",
  MANAGEMENT_ADMIN: "bg-[#fbe3d9] text-[#a33517] border-[#c8421f]/30",
  EVENT_MANAGER:    "bg-[#e3f1ef]   text-[#0f6b63]   border-[#0f6b63]/30",
  INTERNAL_USER:    "bg-[#e3f1ef]    text-[#0f6b63]    border-[#0f6b63]/30",
  EXTERNAL_USER:    "bg-[#fdf1c8]  text-[#8a5a00]  border-[#e9a11a]/50",
};

const ROLE_AVATAR: Record<string, string> = {
  DEV_ADMIN:        "bg-[#f9dcd5]    text-[#a1001a]",
  MANAGEMENT_ADMIN: "bg-[#fbe3d9] text-[#a33517]",
  EVENT_MANAGER:    "bg-[#e3f1ef]   text-[#0f6b63]",
  INTERNAL_USER:    "bg-[#e3f1ef]    text-[#0f6b63]",
  EXTERNAL_USER:    "bg-[#fde9a8]  text-[#8a5a00]",
};

const STATUS_LABEL: Record<string, { text: string; color: string; bg: string }> = {
  REGISTRATION_OPEN:   { text: "Open",      color: "text-[#0f6b63]", bg: "bg-[#d9efe9]" },
  EVENT_LIVE:          { text: "Live",       color: "text-[#1c1812]",    bg: "bg-[#fde9a8]" },
  COMPLETED:           { text: "Completed",  color: "text-[#1c1812]/65",   bg: "bg-[#efe4cc]" },
  CANCELLED:           { text: "Cancelled",  color: "text-[#a1001a]",     bg: "bg-[#f9dcd5]" },
  REGISTRATION_CLOSED: { text: "Closed",     color: "text-[#8a5a00]",   bg: "bg-[#fde9a8]" },
  TEMPORARILY_CLOSED:  { text: "Paused",     color: "text-[#c8421f]",  bg: "bg-[#ffe0c7]" },
  DRAFT:               { text: "Draft",      color: "text-[#1c1812]/65",   bg: "bg-[#efe4cc]" },
  UPCOMING:            { text: "Upcoming",   color: "text-[#1c1812]",     bg: "bg-[#fde9a8]" },
};

type MemberUser = { _id: string; fullName: string; email: string; role: string };
type TeamData = {
  _id: string; leader: string; members: string[]; size: number;
  event: { _id: string; name: string; status: string; category?: string } | null;
  memberUsers: MemberUser[];
  pendingInvites: { inviteeEmail: string }[];
};
type EventData = {
  _id: string; name: string; status: string; category?: string;
  teamSize?: number; prizeMoney?: number;
  team: { _id: string; leader: string; size: number } | null;
};
type UserDetail = {
  _id: string; fullName: string; email: string; role: string;
  mobileNumber?: string; gender?: string; department?: string;
  program?: string; branch?: string; year?: string; semester?: string;
  section?: string; enrollmentNumber?: string; dayScholarOrHosteller?: string;
  collegeName?: string; city?: string; state?: string; participantId?: string;
  accommodationNeeded?: boolean; profilePhotoUrl?: string;
  address?: string; emergencyContactName?: string; emergencyContactNumber?: string;
  createdAt?: string;
};

type Tab = "profile" | "events" | "teams" | "actions" | "role";

export default function DevUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [teams, setTeams] = useState<TeamData[]>([]);
  const [events, setEvents] = useState<EventData[]>([]);
  const [allEvents, setAllEvents] = useState<{ _id: string; name: string; status: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  // Role tab state
  const [newRole, setNewRole] = useState("");
  const [savingRole, setSavingRole] = useState(false);

  // Actions tab state
  const [registerEventId, setRegisterEventId] = useState("");
  const [registering, setRegistering] = useState(false);
  const [inviteTeamId, setInviteTeamId] = useState("");
  const [inviteeEmail, setInviteeEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  async function reload() {
    const d = await fetch(`/api/admin/user/${id}`).then((r) => r.json());
    setUser(d.user ?? null);
    setTeams(d.teams ?? []);
    setEvents(d.events ?? []);
    setNewRole(d.user?.role ?? "");
  }

  useEffect(() => {
    reload()
      .catch(() => {})
      .finally(() => setLoading(false));

    // Fetch all events for register dropdown
    fetch("/api/events")
      .then((r) => r.json())
      .then((d) => {
        const evts = Array.isArray(d) ? d : d.events ?? [];
        setAllEvents(evts.filter((e: { status: string }) => e.status === "REGISTRATION_OPEN"));
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleRoleChange() {
    if (!user || newRole === user.role) return;
    const roleWord: Record<string, string> = { DEV_ADMIN: "a developer admin", MANAGEMENT_ADMIN: "a management admin", EVENT_MANAGER: "an event manager", INTERNAL_USER: "an OPJU participant", EXTERNAL_USER: "an external participant" };
    if (!confirm(`Make ${user.fullName} ${roleWord[newRole] ?? newRole}? This changes what they can see and do.`)) return;
    setSavingRole(true);
    try {
      const res = await fetch("/api/admin/user/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: id, newRole }),
      });
      const d = await res.json();
      if (d.success) {
        setUser((prev) => prev ? { ...prev, role: newRole } : prev);
        notify.success("Role updated successfully.");
      } else {
        notify.error(d.error ?? "Failed to update role.");
      }
    } catch {
      notify.error("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      setSavingRole(false);
    }
  }

  async function handleDeleteTeam(teamId: string) {
    if (!confirm("Delete this team? This cannot be undone.")) return;
    const res = await fetch(`/api/admin/team/${teamId}`, { method: "DELETE" });
    const d = await res.json();
    if (d.success) {
      notify.success("Team deleted.");
      await reload();
    } else {
      notify.error(d.error ?? "Failed to delete team.");
    }
  }

  async function handleRemoveMember(teamId: string, memberEmail: string) {
    if (!confirm(`Remove ${memberEmail} from this team?`)) return;
    const res = await fetch(`/api/admin/team/${teamId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberEmail }),
    });
    const d = await res.json();
    if (d.success) {
      notify.success("Member removed.");
      await reload();
    } else {
      notify.error(d.error ?? "Failed to remove member.");
    }
  }

  async function handleRegister() {
    if (!registerEventId || !user) return;
    setRegistering(true);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaderEmail: user.email, eventId: registerEventId }),
      });
      const d = await res.json();
      if (d.success) {
        notify.success("User registered for the event.");
        setRegisterEventId("");
        await reload();
      } else {
        notify.error(d.error ?? "Registration failed.");
      }
    } catch {
      notify.error("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      setRegistering(false);
    }
  }

  async function handleSendInvite() {
    if (!inviteTeamId || !inviteeEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch(`/api/admin/team/${inviteTeamId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteeEmail: inviteeEmail.trim() }),
      });
      const d = await res.json();
      if (d.success) {
        notify.success("Invitation sent.");
        setInviteeEmail("");
        await reload();
      } else {
        notify.error(d.error ?? "Failed to send invite.");
      }
    } catch {
      notify.error("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      setInviting(false);
    }
  }

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="space-y-3 animate-pulse w-full max-w-3xl px-4">
        <div className="h-4 bg-[#e4d6b8] rounded w-24" />
        <div className="h-8 bg-[#e4d6b8] rounded w-48" />
        <div className="h-32 bg-[#e4d6b8] rounded-2xl" />
      </div>
    </div>
  );

  if (!user) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <p className="text-sm text-[#1c1812]/65">User not found.</p>
    </div>
  );

  const isExternal = user.role === "EXTERNAL_USER";

  const profileFields: [string, string | boolean | undefined][] = [
    ["Email",            user.email],
    ["Mobile",           user.mobileNumber],
    ["Gender",           user.gender],
    ["Department",       user.department],
    ["Program",          user.program],
    ["Branch",           user.branch],
    ["Year",             user.year],
    ...(user.role === "INTERNAL_USER"
      ? ([
          ["Semester",             user.semester],
          ["Section",              user.section],
          ["Enrollment No.",       user.enrollmentNumber],
          ["Day Scholar / Hosteller", user.dayScholarOrHosteller],
        ] as [string, string | undefined][])
      : isExternal
      ? ([
          ["College Name",         user.collegeName],
          ["City",                 user.city],
          ["State",                user.state],
          ["Participant ID",       user.participantId],
          ["Accommodation Needed", user.accommodationNeeded ? "Yes" : "No"],
        ] as [string, string | undefined][])
      : []),
    ["Address",              user.address],
    ["Emergency Contact",    user.emergencyContactName],
    ["Emergency Contact No.", user.emergencyContactNumber],
    ["Joined",               user.createdAt ? new Date(user.createdAt).toLocaleDateString() : undefined],
  ];

  const TABS: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: "profile", label: "Profile",  icon: <User className="h-3.5 w-3.5" /> },
    { key: "events",  label: "Events",   icon: <CalendarDays className="h-3.5 w-3.5" />, count: events.length },
    { key: "teams",   label: "Teams",    icon: <UsersRound className="h-3.5 w-3.5" />,  count: teams.length },
    { key: "actions", label: "Actions",  icon: <Zap className="h-3.5 w-3.5" /> },
    { key: "role",    label: "Role",     icon: <Shield className="h-3.5 w-3.5" /> },
  ];

  const inputCls = "w-full px-3 py-2 rounded-xl border-2 border-[#1c1812] bg-white text-sm text-[#1c1812]/85 focus:outline-none focus:ring-2 focus:ring-[#f5c928] focus:border-[#1c1812]/30 transition-all";
  const selectCls = "w-full px-3 py-2 rounded-xl border-2 border-[#1c1812] bg-white text-sm text-[#1c1812]/85 focus:outline-none focus:ring-2 focus:ring-[#f5c928] focus:border-[#1c1812]/30 transition-all";

  return (
    <div className="">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              {user.profilePhotoUrl ? (
                <Image
                  src={user.profilePhotoUrl} alt="Profile"
                  width={48} height={48}
                  className="rounded-full object-cover border border-[#1c1812]/20 shrink-0"
                  unoptimized
                />
              ) : (
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-base font-bold shrink-0 ${ROLE_AVATAR[user.role] ?? "bg-[#efe4cc] text-[#1c1812]/75"}`}>
                  {user.fullName[0]?.toUpperCase()}
                </div>
              )}
              <div>
                <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">{user.fullName}</TicketTitle>
                <p className="text-xs text-[#1c1812]/65">{user.email}</p>
              </div>
            </div>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0 mt-1 ${ROLE_CHIP[user.role] ?? "bg-[#f6efdf] text-[#1c1812]/75 border-[#1c1812]/20"}`}>
            {user.role.replace(/_/g, " ")}
          </span>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === tab.key
                  ? "bg-[#0f6b63] text-white"
                  : "bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] text-[#1c1812]/75 hover:border-[#1c1812]/30 hover:text-[#0f6b63]"
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.key ? "bg-white/20 text-white" : "bg-[#f6efdf] text-[#0f6b63]"
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Profile tab */}
        {activeTab === "profile" && (
          <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
            <p className="text-xs font-semibold text-[#1c1812]/65 mb-4">Profile details</p>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              {profileFields.map(([label, value]) =>
                value !== undefined && value !== "" ? (
                  <div key={String(label)}>
                    <dt className="text-xs text-[#1c1812]/65">{label}</dt>
                    <dd className="text-sm font-medium text-[#1c1812] mt-0.5">{String(value)}</dd>
                  </div>
                ) : null
              )}
            </dl>
          </div>
        )}

        {/* Events tab */}
        {activeTab === "events" && (
          <div className="">
            {events.length === 0 ? (
              <div className="bg-white/60 border-[3px] border-dashed border-[#1c1812]/30 rounded-2xl py-12 text-center">
                <CalendarDays className="h-8 w-8 mx-auto mb-3 text-[#1c1812]/45" />
                <p className="text-sm font-medium text-[#1c1812]/65">Not registered in any events</p>
              </div>
            ) : (
              <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl overflow-hidden divide-y divide-[#1c1812]/10">
                {events.map((ev) => {
                  const label = STATUS_LABEL[ev.status] ?? { text: ev.status, color: "text-[#1c1812]/65", bg: "bg-[#efe4cc]" };
                  return (
                    <div key={ev._id} className="flex items-center gap-3 px-4 py-3.5">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#1c1812] truncate">{ev.name}</p>
                        <p className="text-xs text-[#1c1812]/65 mt-0.5">
                          {[ev.category, ev.team?.leader === user.email ? "Leader" : "Member"].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {ev.team?.leader === user.email && (
                          <Crown className="h-3.5 w-3.5 text-[#8a5a00]" />
                        )}
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${label.bg} ${label.color}`}>
                          {label.text}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Teams tab */}
        {activeTab === "teams" && (
          <div className="space-y-4">
            {teams.length === 0 ? (
              <div className="bg-white/60 border-[3px] border-dashed border-[#1c1812]/30 rounded-2xl py-12 text-center">
                <UsersRound className="h-8 w-8 mx-auto mb-3 text-[#1c1812]/45" />
                <p className="text-sm font-medium text-[#1c1812]/65">No teams</p>
              </div>
            ) : teams.map((team) => (
              <div key={team._id} className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl overflow-hidden">
                {/* Team header */}
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1c1812]/10">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1c1812] truncate">{team.event?.name ?? "Unknown event"}</p>
                    <p className="text-xs text-[#1c1812]/65 mt-0.5">
                      {team.leader === user.email ? "Leader" : "Member"} · {team.members.length} member{team.members.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {team.event && (
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full shrink-0 ${
                        (STATUS_LABEL[team.event.status] ?? { bg: "bg-[#efe4cc]" }).bg
                      } ${(STATUS_LABEL[team.event.status] ?? { color: "text-[#1c1812]/65" }).color}`}>
                        {(STATUS_LABEL[team.event.status] ?? { text: team.event.status }).text}
                      </span>
                    )}
                    <button
                      onClick={() => handleDeleteTeam(team._id)}
                      className="p-1.5 rounded-lg hover:bg-[#f9dcd5] text-[#1c1812]/65 hover:text-[#a1001a] transition-colors"
                      title="Delete team"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Members list */}
                <div className="divide-y divide-[#1c1812]/10">
                  {team.memberUsers.map((member) => (
                    <div key={member._id} className="flex items-center gap-2.5 px-4 py-2.5">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${ROLE_AVATAR[member.role] ?? "bg-[#efe4cc] text-[#1c1812]/75"}`}>
                        {member.fullName[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#1c1812] truncate">{member.fullName}</p>
                        <p className="text-xs text-[#1c1812]/65 truncate">{member.email}</p>
                      </div>
                      {member.email === team.leader && (
                        <Crown className="h-3 w-3 text-[#8a5a00] shrink-0" />
                      )}
                      {member.email !== team.leader && (
                        <button
                          onClick={() => handleRemoveMember(team._id, member.email)}
                          className="p-1 rounded hover:bg-[#f9dcd5] text-[#1c1812]/45 hover:text-[#a1001a] transition-colors shrink-0"
                          title="Remove member"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Pending invites */}
                {team.pendingInvites.length > 0 && (
                  <div className="border-t border-[#1c1812]/10 px-4 py-2.5">
                    <p className="text-xs text-[#1c1812]/65 mb-1.5">Pending invites</p>
                    <div className="flex flex-wrap gap-1.5">
                      {team.pendingInvites.map((inv) => (
                        <span key={inv.inviteeEmail} className="text-xs bg-[#fdf1c8] border border-[#e9a11a]/50 text-[#8a5a00] px-2 py-0.5 rounded-full">
                          {inv.inviteeEmail}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Actions tab */}
        {activeTab === "actions" && (
          <div className="space-y-4">

            {/* Register for event */}
            <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-[#d9efe9] flex items-center justify-center">
                  <Plus className="h-3.5 w-3.5 text-[#0f6b63]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1c1812]">Register for event</p>
                  <p className="text-xs text-[#1c1812]/65">Create a solo team for this user in an open event</p>
                </div>
              </div>
              <div className="space-y-3">
                <select value={registerEventId} onChange={(e) => setRegisterEventId(e.target.value)} className={selectCls}>
                  <option value="">Select an open event…</option>
                  {allEvents.map((ev) => (
                    <option key={ev._id} value={ev._id}>{ev.name}</option>
                  ))}
                </select>
                {allEvents.length === 0 && (
                  <p className="text-xs text-[#1c1812]/65">No events with open registration.</p>
                )}
                <button
                  onClick={handleRegister}
                  disabled={!registerEventId || registering}
                  className="px-4 py-2 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] text-white text-sm font-bold hover:bg-[#0b4f49] disabled:opacity-40 transition-colors"
                >
                  {registering ? "Registering…" : "Register"}
                </button>
              </div>
            </div>

            {/* Send team invite */}
            <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-[#fde9a8] flex items-center justify-center">
                  <Send className="h-3.5 w-3.5 text-[#0f6b63]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1c1812]">Send team invite</p>
                  <p className="text-xs text-[#1c1812]/65">Invite another user to one of this user&apos;s teams</p>
                </div>
              </div>
              {teams.length === 0 ? (
                <p className="text-xs text-[#1c1812]/65">User must be in a team first.</p>
              ) : (
                <div className="space-y-3">
                  <select value={inviteTeamId} onChange={(e) => setInviteTeamId(e.target.value)} className={selectCls}>
                    <option value="">Select a team…</option>
                    {teams.filter((t) => t.leader === user.email).map((t) => (
                      <option key={t._id} value={t._id}>{t.event?.name ?? "Unknown event"}</option>
                    ))}
                  </select>
                  <input
                    type="email"
                    value={inviteeEmail}
                    onChange={(e) => setInviteeEmail(e.target.value)}
                    placeholder="Invitee email address"
                    className={inputCls}
                  />
                  <button
                    onClick={handleSendInvite}
                    disabled={!inviteTeamId || !inviteeEmail.trim() || inviting}
                    className="px-4 py-2 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] text-white text-sm font-bold hover:bg-[#0b4f49] disabled:opacity-40 transition-colors"
                  >
                    {inviting ? "Sending…" : "Send invite"}
                  </button>
                  {teams.filter((t) => t.leader === user.email).length === 0 && (
                    <p className="text-xs text-[#8a5a00]">User is not a leader in any team.</p>
                  )}
                </div>
              )}
            </div>

          </div>
        )}

        {/* Role tab */}
        {activeTab === "role" && (
          <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-[#fde9a8] flex items-center justify-center">
                <Shield className="h-3.5 w-3.5 text-[#0f6b63]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1c1812]">Change role</p>
                <p className="text-xs text-[#1c1812]/65">Current: <span className="font-medium text-[#1c1812]/85">{user.role.replace(/_/g, " ")}</span></p>
              </div>
            </div>
            <div className="space-y-3">
              <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className={selectCls}>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
                ))}
              </select>
              <button
                onClick={handleRoleChange}
                disabled={savingRole || newRole === user.role}
                className="px-4 py-2 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] text-white text-sm font-bold hover:bg-[#0b4f49] disabled:opacity-40 transition-colors"
              >
                {savingRole ? "Saving…" : "Update role"}
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
