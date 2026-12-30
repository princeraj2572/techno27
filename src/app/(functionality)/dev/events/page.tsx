import GenerateAllEMButton from "./GenerateAllEMButton";
import { TicketTitle } from "@/components/indie/gold-poster";
export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { getAllEventsAction } from "@/features/events/event-actions";
import { CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import QuickStatusToggle from "./QuickStatusToggle";
import AllEventsStatus from "./AllEventsStatus";
import { ALL_EVENTS } from "@/features/events/data/all-events";

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
  REGISTRATION_OPEN:   { text: "Open",      color: "text-[#0f6b63]" },
  EVENT_LIVE:          { text: "Live now",  color: "text-[#0f6b63]"  },
  COMPLETED:           { text: "Completed", color: "text-[#1c1812]/65"   },
  CANCELLED:           { text: "Cancelled", color: "text-[#a1001a]"     },
  REGISTRATION_CLOSED: { text: "Closed",    color: "text-[#8a5a00]"   },
  TEMPORARILY_CLOSED:  { text: "Paused",    color: "text-[#c8421f]"  },
  DRAFT:               { text: "Draft",     color: "text-[#1c1812]/65"   },
  UPCOMING:            { text: "Upcoming",  color: "text-[#1c1812]"     },
};

const STATUS_BORDER: Record<string, string> = {
  REGISTRATION_OPEN:   "border-l-[#0f6b63]",
  EVENT_LIVE:          "border-l-[#0f6b63]",
  COMPLETED:           "border-l-[#1c1812]/30",
  CANCELLED:           "border-l-[#c8421f]",
  REGISTRATION_CLOSED: "border-l-[#e9a11a]",
  TEMPORARILY_CLOSED:  "border-l-[#ff6a00]",
  DRAFT:               "border-l-[#1c1812]/20",
  UPCOMING:            "border-l-[#e9a11a]",
};

type Row = { _id: string; name: string; status: string; mainEvent?: string; teamSize?: number; internalFee?: number; externalFee?: number; prizeMoney?: number; category?: string };
const FEST_ORDER = ALL_EVENTS.map((e) => e.slug);
const festName = (key: string, fallback: string) => ALL_EVENTS.find((e) => e.slug === key)?.name ?? fallback;

export default async function DevEventsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");

  const { q = "", status = "" } = await searchParams;
  const all: Row[] = await getAllEventsAction().catch(() => []);
  const needle = q.trim().toLowerCase();
  const events = all.filter((e) => (!status || e.status === status) && (!needle || `${e.name} ${e.category ?? ""}`.toLowerCase().includes(needle)));
  // grouped by fest (Drobotics, Kalakriti, ...), in website order
  const groups = new Map<string, Row[]>();
  for (const e of events) groups.set(e.mainEvent || e._id, [...(groups.get(e.mainEvent || e._id) ?? []), e]);
  const rank = (k: string) => { const i = FEST_ORDER.indexOf(k); return i < 0 ? 1e9 : i; };
  const fests = [...groups.entries()].sort(([a], [b]) => rank(a) - rank(b));
  const filtered = Boolean(needle || status);

  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Events</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">{filtered ? `${events.length} of ${all.length} events` : `${all.length} events in ${fests.length} fests`}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <GenerateAllEMButton />
            <GenerateAllEMButton faculty />
            <Link
              href="/dev/seed"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0f6b63] hover:text-[#0f6b63] border border-[#1c1812]/30 rounded-lg px-3 py-2"
            >
              <Plus className="h-3.5 w-3.5" /> Seed
            </Link>
          </div>
        </div>

        {/* one status for every event at once (password-checked) */}
        <AllEventsStatus total={all.length} counts={all.reduce<Record<string, number>>((m, e) => ({ ...m, [e.status]: (m[e.status] ?? 0) + 1 }), {})} />

        {/* search and status filter (plain GET form: works without JavaScript, the URL can be shared) */}
        <form className="flex flex-wrap gap-2" role="search">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search events or categories"
            aria-label="Search events"
            className="h-10 min-w-0 flex-1 rounded-xl border-2 border-[#1c1812] bg-white px-3 text-sm text-[#1c1812] focus:outline-none focus:ring-2 focus:ring-[#f5c928]"
          />
          <select name="status" defaultValue={status} aria-label="Filter by status" className="h-10 rounded-xl border-2 border-[#1c1812] bg-white px-3 text-sm text-[#1c1812]">
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v.text}</option>)}
          </select>
          <button className="h-10 rounded-xl border-2 border-[#1c1812] bg-[#0f6b63] px-4 text-sm font-bold text-white shadow-[0_2px_0_#1c1812] hover:bg-[#0b4f49]">Search</button>
          {filtered && <Link href="/dev/events" className="grid h-10 place-items-center px-2 text-sm font-semibold text-[#0f6b63] hover:underline">Clear</Link>}
        </form>

        {/* Events list, grouped by fest */}
        <div className="space-y-6">
          {filtered && events.length === 0 ? (
            <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] px-4 py-6 text-center text-sm text-[#1c1812]/75">
              No events match. <Link href="/dev/events" className="font-semibold text-[#0f6b63] underline">Show all events</Link>
            </p>
          ) : all.length === 0 ? (
            <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-12 text-center">
              <CalendarDays className="h-8 w-8 mx-auto mb-3 text-[#1c1812]/25" />
              <p className="text-sm font-medium text-[#1c1812]/65">No events yet</p>
              <Link href="/dev/seed" className="text-xs text-[#0f6b63] hover:underline mt-1 block tap-target">
                Seed dummy events
              </Link>
            </div>
          ) : (
            fests.map(([key, list]) => (
            <section key={key} aria-label={festName(key, list[0].name)} className="space-y-2">
              <h2 className="flex items-baseline gap-2 text-sm font-bold text-[#1c1812]">
                {festName(key, list[0].name.split(":")[0])}
                <span className="text-xs font-normal text-[#1c1812]/65">{list.length} event{list.length === 1 ? "" : "s"}</span>
              </h2>
            {list.map((event) => {
              const border = STATUS_BORDER[event.status] ?? "border-l-[#1c1812]/20";
              const label  = STATUS_LABEL[event.status]  ?? { text: event.status.replace(/_/g, " "), color: "text-[#1c1812]/65" };
              return (
                <div key={event._id} className={`bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] border-l-[6px] ${border} rounded-2xl px-4 py-3.5 flex items-center gap-3`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#1c1812] truncate">{event.name}</p>
                    <p className="text-xs text-[#1c1812]/65 mt-0.5">
                      {[
                        event.category,
                        `Team: ${event.teamSize ?? 1}`,
                        `Internal: ₹${event.internalFee ?? 0}`,
                        `External: ₹${event.externalFee ?? 0}`,
                        event.prizeMoney ? `Prize: ₹${event.prizeMoney.toLocaleString("en-IN")}` : null,
                      ].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className={`text-xs font-medium shrink-0 ${label.color}`}>{label.text}</span>
                  <QuickStatusToggle key={event.status} eventId={event._id} eventName={event.name} currentStatus={event.status} />
                  <Link href={`/dev/events/${event._id}`} className="text-xs text-[#0f6b63] hover:text-[#0f6b63] font-medium shrink-0 tap-target">
                    Manage
                  </Link>
                </div>
              );
            })}
            </section>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
