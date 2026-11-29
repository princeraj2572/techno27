export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { AuditLog } from "@/features/management/auditLog.model";
import { User } from "@/features/users/user.model";
import { ACTIVITY_KINDS, ago, loadActivity } from "@/features/management/activity";
import { TicketTitle } from "@/components/indie/gold-poster";

const RANGES: Record<string, { label: string; days: number }> = {
  today: { label: "Today", days: 1 },
  week: { label: "Last 7 days", days: 7 },
  month: { label: "Last 30 days", days: 30 },
};
const LIMIT = 50;
const select = "h-10 rounded-xl border-2 border-[#1c1812] bg-white px-3 text-sm text-[#1c1812]";

export default async function DevLogsPage({ searchParams }: { searchParams: Promise<{ page?: string; kind?: string; who?: string; range?: string }> }) {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");

  const { page: rawPage, kind = "", who = "", range = "" } = await searchParams;
  const page = Math.max(1, parseInt(rawPage ?? "1", 10) || 1);
  const since = RANGES[range] ? new Date(Date.now() - RANGES[range].days * 86_400_000) : undefined;

  await connectToDatabase();
  const performerIds = (await AuditLog.distinct("performedBy")) as Types.ObjectId[];
  const [people, { items, total }] = await Promise.all([
    User.find({ _id: { $in: performerIds } }).select("fullName").sort({ fullName: 1 }).lean<{ _id: Types.ObjectId; fullName: string }[]>(),
    loadActivity({ limit: LIMIT, skip: (page - 1) * LIMIT, actions: ACTIVITY_KINDS[kind]?.actions, who, since }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const filtered = Boolean(kind || who || range);
  const pageHref = (p: number) => `/dev/logs?${new URLSearchParams(Object.entries({ kind, who, range, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Audit log</TicketTitle>
        <p className="text-xs text-[#1c1812]/65">{total} change{total === 1 ? "" : "s"}{filtered ? " match these filters" : " recorded"}</p>
      </div>

      {/* filters: plain GET form, so a filtered view can be bookmarked or shared */}
      <form className="flex flex-wrap gap-2" aria-label="Filter the log">
        <select name="kind" defaultValue={kind} aria-label="Kind of change" className={select}>
          <option value="">Every kind of change</option>
          {Object.entries(ACTIVITY_KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select name="who" defaultValue={who} aria-label="Made by" className={select}>
          <option value="">Anyone</option>
          {people.map((p) => <option key={String(p._id)} value={String(p._id)}>{p.fullName}</option>)}
        </select>
        <select name="range" defaultValue={range} aria-label="When" className={select}>
          <option value="">Any time</option>
          {Object.entries(RANGES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <button className="h-10 rounded-xl border-2 border-[#1c1812] bg-[#0f6b63] px-4 text-sm font-bold text-white shadow-[0_2px_0_#1c1812] hover:bg-[#0b4f49]">Filter</button>
        {filtered && <Link href="/dev/logs" className="grid h-10 place-items-center px-2 text-sm font-semibold text-[#0f6b63] hover:underline">Clear</Link>}
      </form>

      {items.length === 0 ? (
        <p className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] px-4 py-8 text-center text-sm text-[#1c1812]/75">
          {filtered ? "No changes match these filters." : "No changes recorded yet. Status, fee, payment and role changes appear here."}
        </p>
      ) : (
        <ul className="divide-y-2 divide-[#1c1812]/10 overflow-hidden rounded-2xl border-[3px] border-[#1c1812] bg-white shadow-[0_4px_0_#1c1812]">
          {items.map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-3 text-sm">
              <p className="min-w-0 flex-1 text-[#1c1812]"><span className="font-bold">{a.who}</span> {a.text}</p>
              <time dateTime={a.when} title={new Date(a.when).toLocaleString("en-IN")} className="shrink-0 text-xs tabular-nums text-[#1c1812]/65">{ago(a.when)}</time>
              {a.reason && <p className="w-full text-xs text-[#1c1812]/65">Reason: {a.reason}</p>}
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          <p className="text-[#1c1812]/65">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            {page > 1 && <Link href={pageHref(page - 1)} className="rounded-xl border-2 border-[#1c1812] bg-white px-3 py-1.5 font-semibold hover:bg-[#f6efdf]">Newer</Link>}
            {page < totalPages && <Link href={pageHref(page + 1)} className="rounded-xl border-2 border-[#1c1812] bg-white px-3 py-1.5 font-semibold hover:bg-[#f6efdf]">Older</Link>}
          </div>
        </nav>
      )}
    </div>
  );
}
