export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { Team } from "@/features/teams/team.model";
import { Event } from "@/features/events/event.model";
import { Button } from "@/components/ui/button";
import { UsersRound, ChevronRight } from "lucide-react";
import Link from "next/link";
import { TicketTitle } from "@/components/indie/gold-poster";
import { Types } from "mongoose";
import { literalRegex } from "@/lib/search";
import { loadEventGroups } from "@/features/events/event-groups";

async function getTeamsPage(page: number, limit: number, q: string, event: string) {
  await connectToDatabase();
  // filter by event, and by leader or member email (matched literally)
  const filter: Record<string, unknown> = {};
  if (event && Types.ObjectId.isValid(event)) filter.event = event;
  if (q.trim()) filter.$or = [{ leader: literalRegex(q) }, { members: literalRegex(q) }];
  const [teams, total] = await Promise.all([
    Team.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Team.countDocuments(filter),
  ]);
  const eventIds = [...new Set(teams.map((t: { event: unknown }) => String(t.event)))];
  const events = await Event.find({ _id: { $in: eventIds } }).select("name").lean();
  const eventMap = Object.fromEntries(
    events.map((e: { _id: unknown; name: string }) => [String(e._id), e.name])
  );
  const rows = teams.map((t: { event: unknown }) => ({
    ...t,
    eventName: eventMap[String(t.event)] ?? "Unknown",
  }));
  return { rows: JSON.parse(JSON.stringify(rows)), total };
}

export default async function AdminTeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; event?: string }>;
}) {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(user.role)) redirect("/dashboard");

  const { page: rawPage, q = "", event = "" } = await searchParams;
  const page = Math.max(1, parseInt(rawPage ?? "1"));
  const limit = 25;

  const [{ rows: teams, total }, eventGroups] = await Promise.all([
    getTeamsPage(page, limit, q, event).catch(() => ({ rows: [], total: 0 })),
    loadEventGroups(),
  ]);
  const filtered = Boolean(q.trim() || event);
  const keep = `${q ? `&q=${encodeURIComponent(q)}` : ""}${event ? `&event=${event}` : ""}`;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Teams</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">{total} {filtered ? "matching" : "registered"} team{total === 1 ? "" : "s"}</p>
          </div>
        </div>

        {/* search by email, filter by event */}
        <form className="flex flex-wrap gap-2" role="search">
          <input name="q" defaultValue={q} aria-label="Search teams" placeholder="Leader or member email"
            className="h-10 min-w-0 flex-1 rounded-xl border-2 border-[#1c1812] bg-white px-3 text-sm text-[#1c1812] focus:outline-none focus:ring-2 focus:ring-[#f5c928]" />
          <select name="event" defaultValue={event} aria-label="Filter by event" className="h-10 max-w-full rounded-xl border-2 border-[#1c1812] bg-white px-3 text-sm text-[#1c1812]">
            <option value="">All events</option>
            {eventGroups.map((g) => (
              <optgroup key={g.fest} label={g.fest}>{g.events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</optgroup>
            ))}
          </select>
          <button className="h-10 rounded-xl border-2 border-[#1c1812] bg-[#0f6b63] px-4 text-sm font-bold text-white shadow-[0_2px_0_#1c1812] hover:bg-[#0b4f49]">Search</button>
          {filtered && <Link href="/admin/teams" className="grid h-10 place-items-center px-2 text-sm font-semibold text-[#0f6b63] hover:underline">Clear</Link>}
        </form>

        {/* Teams list */}
        <div className="space-y-2">
          {teams.length === 0 ? (
            <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-12 text-center">
              <UsersRound className="h-8 w-8 mx-auto mb-3 text-[#1c1812]/25" />
              <p className="text-sm font-medium text-[#1c1812]/65">No teams yet</p>
            </div>
          ) : (
            teams.map((t: { _id: string; leader: string; eventName: string; members: string[]; size: number }) => {
              const fillPct = Math.round((t.members.length / t.size) * 100);
              const isFull  = t.members.length >= t.size;
              return (
                <div key={t._id} className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] border-l-[6px] border-l-[#0f6b63]/50 rounded-2xl px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#d9efe9] flex items-center justify-center text-xs font-bold text-[#0f6b63] shrink-0">
                      {t.leader[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1c1812] truncate">{t.eventName}</p>
                      <p className="text-xs text-[#1c1812]/65 truncate">{t.leader}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-[#efe4cc] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isFull ? "bg-[#0f6b63]" : "bg-[#0f6b63]"}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <span className="text-xs text-[#1c1812]/65 tabular-nums">
                          {t.members.length}/{t.size}
                        </span>
                      </div>
                      {isFull && (
                        <span className="text-[10px] font-semibold bg-[#d9efe9] text-[#0f6b63] border border-[#0f6b63]/40 px-1.5 py-0.5 rounded-full">
                          Full
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-[#1c1812]/65">
                {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                {page > 1 ? (
                  <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                    <Link href={`/admin/teams?page=${page - 1}${keep}`}>← Prev</Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" className="h-8 text-xs" disabled>← Prev</Button>
                )}
                <span className="text-xs text-[#1c1812]/65">{page} / {totalPages}</span>
                {page < totalPages ? (
                  <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                    <Link href={`/admin/teams?page=${page + 1}${keep}`}>Next <ChevronRight className="h-3 w-3 ml-0.5" /></Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" className="h-8 text-xs" disabled>Next <ChevronRight className="h-3 w-3 ml-0.5" /></Button>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
