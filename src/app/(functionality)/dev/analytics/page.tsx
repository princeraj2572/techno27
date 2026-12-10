export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { PageView } from "@/features/analytics/pageView.model";
import { User } from "@/features/users/user.model";
import { Team } from "@/features/teams/team.model";
import { Event } from "@/features/events/event.model";
import { Transaction } from "@/features/payments/transaction.model";
import { ALL_EVENTS } from "@/features/events/data/all-events";
import { TicketTitle } from "@/components/indie/gold-poster";
import AutoRefresh from "./auto-refresh";
import DownloadReport, { DownloadPdf, type ReportSheet } from "./download-report";

const RANGES = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;
const TZ = "Asia/Kolkata";
const BAR = "#0f6b63"; // one series, one hue
const CARD = "rounded-2xl border-[3px] border-[#1c1812] bg-white shadow-[0_4px_0_#1c1812]";

type Row = { _id: string; views: number; visitors: number };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD in IST

export default async function DevAnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");

  const { range: raw = "30" } = await searchParams;
  const range = (raw in RANGES ? raw : "30") as keyof typeof RANGES;
  const days = Number(range);
  const since = new Date(Date.now() - (days - 1) * 86_400_000);
  since.setHours(0, 0, 0, 0);

  await connectToDatabase();
  const match = { $match: { createdAt: { $gte: since } } };
  const per = (key: unknown) => [match, { $group: { _id: key, views: { $sum: 1 }, v: { $addToSet: "$visitor" } } }, { $project: { views: 1, visitors: { $size: "$v" } } }];
  const fiveMinAgo = new Date(Date.now() - 5 * 60_000);
  const [liveVisitors, livePages, hourRows, eventViews, teams, festOf, txs] = await Promise.all([
    PageView.distinct("visitor", { createdAt: { $gte: fiveMinAgo } }),
    PageView.aggregate<{ _id: string; visitors: number }>([{ $match: { createdAt: { $gte: fiveMinAgo } } }, { $group: { _id: "$path", v: { $addToSet: "$visitor" } } }, { $project: { visitors: { $size: "$v" } } }, { $sort: { visitors: -1 } }, { $limit: 6 }]),
    PageView.aggregate<{ _id: { d: number; h: number }; n: number }>([match, { $group: { _id: { d: { $isoDayOfWeek: { date: "$createdAt", timezone: TZ } }, h: { $hour: { date: "$createdAt", timezone: TZ } } }, n: { $sum: 1 } } }]),
    PageView.aggregate<Row>([{ $match: { createdAt: { $gte: since }, path: /^\/events\/[^/]+$/ } }, { $group: { _id: "$path", views: { $sum: 1 }, v: { $addToSet: "$visitor" } } }, { $project: { views: 1, visitors: { $size: "$v" } } }]),
    Team.find({ createdAt: { $gte: since } }).select("event leader members").lean<{ event: unknown; leader: string; members?: string[] }[]>(),
    Event.find().select("mainEvent").lean<{ _id: unknown; mainEvent?: string }[]>().then((es) => new Map(es.map((e) => [String(e._id), e.mainEvent ?? ""]))),
    Transaction.find({ createdAt: { $gte: since } }).select("userEmail clearanceApproval").lean<{ userEmail: string; clearanceApproval: boolean }[]>(),
  ]);
  const [daily, pages, refs, devices, signups] = await Promise.all([
    PageView.aggregate<Row>(per({ $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } })),
    PageView.aggregate<Row>([...per("$path"), { $sort: { views: -1 } }, { $limit: 12 }]),
    PageView.aggregate<Row>([{ $match: { createdAt: { $gte: since }, ref: { $exists: true, $ne: null } } }, { $group: { _id: "$ref", views: { $sum: 1 }, v: { $addToSet: "$visitor" } } }, { $project: { views: 1, visitors: { $size: "$v" } } }, { $sort: { visitors: -1 } }, { $limit: 8 }]),
    PageView.aggregate<Row>(per("$device")),
    User.countDocuments({ createdAt: { $gte: since }, role: { $in: ["INTERNAL_USER", "EXTERNAL_USER"] } }),
  ]);

  // every day in the range, zero-filled, so gaps show as gaps
  const byDay = new Map(daily.map((d) => [d._id, d]));
  const series = Array.from({ length: days }, (_, i) => {
    const key = dayKey(new Date(since.getTime() + i * 86_400_000 + 12 * 3_600_000));
    return { key, views: byDay.get(key)?.views ?? 0, visitors: byDay.get(key)?.visitors ?? 0 };
  });
  const totalViews = series.reduce((a, d) => a + d.views, 0);
  const totalVisits = series.reduce((a, d) => a + d.visitors, 0); // daily uniques, summed
  const today = series[series.length - 1];
  const peak = Math.max(1, ...series.map((d) => d.views));
  const fmtDay = (k: string) => new Date(k + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const devTotal = devices.reduce((a, d) => a + d.views, 0) || 1;

  // funnel: each step counts people in this range (a person registered now may have signed up earlier)
  const registered = new Set(teams.flatMap((t) => [t.leader, ...(t.members ?? [])])).size;
  const paid = new Set(txs.map((t) => t.userEmail)).size;
  const cleared = new Set(txs.filter((t) => t.clearanceApproval).map((t) => t.userEmail)).size;
  const funnel = [
    { label: "Visits", value: totalVisits, note: "daily unique visitors" },
    { label: "Signed up", value: signups, note: "new participant accounts" },
    { label: "Registered", value: registered, note: "people in a team" },
    { label: "Paid", value: paid, note: "sent a transaction ID (external)" },
    { label: "Cleared", value: cleared, note: "payment approved" },
  ];

  // interest per fest: event-page visitors vs teams registered
  const teamsPerFest = new Map<string, number>();
  for (const t of teams) { const f = festOf.get(String(t.event)); if (f) teamsPerFest.set(f, (teamsPerFest.get(f) ?? 0) + 1); }
  const viewsOf = new Map(eventViews.map((r) => [r._id, r]));
  const interest = ALL_EVENTS.map((f) => ({ name: f.name, slug: f.slug, visitors: viewsOf.get(`/events/${f.slug}`)?.visitors ?? 0, views: viewsOf.get(`/events/${f.slug}`)?.views ?? 0, teams: teamsPerFest.get(f.slug) ?? 0 }))
    .sort((a, b) => b.visitors - a.visitors || b.teams - a.teams);
  const maxInterest = Math.max(1, ...interest.map((r) => r.visitors));

  // busiest hours (IST), Mon..Sun x 0..23
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  for (const r of hourRows) grid[r._id.d - 1][r._id.h] += r.n;
  const maxCell = Math.max(1, ...grid.flat());

  const generated = new Date().toLocaleString("en-IN", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" });
  const sheets: ReportSheet[] = [
    { name: "Summary", rows: [
      { Item: "Range", Value: `${RANGES[range]} (${fmtDay(series[0].key)} – ${fmtDay(today.key)})` },
      { Item: "Generated (IST)", Value: generated },
      { Item: "Page views", Value: totalViews },
      { Item: "Visits (daily unique visitors, added up)", Value: totalVisits },
      { Item: "Visitors today", Value: today.visitors },
      { Item: "Page views today", Value: today.views },
      { Item: "New sign-ups", Value: signups },
      { Item: "Not counted", Value: "Staff pages (dev, management, event manager) and bots" },
    ] },
    { name: "Funnel", rows: funnel.map((f, i) => ({ Step: `${i + 1}. ${f.label}`, People: f.value, "Of previous step": i ? pct(f.value, funnel[i - 1].value) : "", Meaning: f.note })) },
    { name: "Daily", rows: series.map((d) => ({ Date: d.key, "Page views": d.views, Visitors: d.visitors })) },
    { name: "Events", rows: interest.map((r) => ({ Event: r.name, "Page visitors": r.visitors, "Page views": r.views, "Teams registered": r.teams, "Teams per 100 visitors": r.visitors ? Number((r.teams / r.visitors * 100).toFixed(1)) : "" })) },
    { name: "Top pages", rows: pages.map((r) => ({ Page: r._id, Views: r.views, Visitors: r.visitors })) },
    { name: "Referrers", rows: refs.map((r) => ({ Site: r._id, Visitors: r.visitors, Views: r.views })) },
    { name: "Devices", rows: ["mobile", "desktop", "tablet"].map((k) => { const n = devices.find((d) => d._id === k)?.views ?? 0; return { Device: k, Views: n, Share: pct(n, devTotal) }; }) },
    { name: "Hours (IST)", rows: grid.map((row, d) => ({ Day: DAYS[d], ...Object.fromEntries(row.map((n, h) => [`${String(h).padStart(2, "0")}:00`, n])) })) },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <TicketTitle className="mb-1 text-3xl leading-[1.1] sm:text-5xl">Analytics</TicketTitle>
          <p className="hidden text-sm font-semibold text-[#1c1812] print:block">Techno-aiMBiAtion 2027 · {RANGES[range]} ({fmtDay(series[0].key)} – {fmtDay(today.key)}) · generated {generated} IST</p>
          <p className="text-sm text-slate-600">Public and participant pages. Staff pages (dev, management, event manager) and bots are not counted.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
        <DownloadPdf fileName={`Techno27_Analytics_${range}d_${today.key}`} />
        <DownloadReport fileName={`Techno27_Analytics_${range}d_${today.key}.xlsx`} sheets={sheets} />
        <nav className="flex gap-1 rounded-xl border-2 border-[#1c1812] bg-white p-1" aria-label="Date range">
          {Object.entries(RANGES).map(([k, label]) => (
            <Link key={k} href={`/dev/analytics?range=${k}`} aria-current={k === range ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${k === range ? "bg-[#1c1812] text-[#f5c928]" : "text-slate-600 hover:bg-slate-100"}`}>
              {label}
            </Link>
          ))}
        </nav>
        </div>
      </div>

      <AutoRefresh />

      {/* right now */}
      <section className={`${CARD} flex flex-wrap items-center gap-x-6 gap-y-3 p-4 print:hidden`} aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3" aria-hidden>
            {liveVisitors.length > 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />}
            <span className={`relative inline-flex h-3 w-3 rounded-full ${liveVisitors.length ? "bg-emerald-500" : "bg-slate-300"}`} />
          </span>
          <p className="text-sm text-slate-600"><span className="text-2xl font-bold tabular-nums text-[#1c1812]">{liveVisitors.length}</span> on the site right now <span className="text-xs text-slate-500">(last 5 min · updates every 30 s)</span></p>
        </div>
        {livePages.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {livePages.map((p) => (
              <li key={p._id} className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-[#1c1812]">{p._id} <span className="text-slate-500">· {p.visitors}</span></li>
            ))}
          </ul>
        )}
      </section>

      {/* headline numbers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Page views", value: totalViews, sub: RANGES[range] },
          { label: "Visits", value: totalVisits, sub: "unique visitors per day, added up" },
          { label: "Today", value: today.visitors, sub: `visitors · ${today.views} views` },
          { label: "New sign-ups", value: signups, sub: RANGES[range] },
        ].map((c) => (
          <div key={c.label} className={`${CARD} p-4`}>
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#1c1812]">{c.value.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* registration funnel */}
      <section className={`${CARD} p-5 break-inside-avoid`}>
        <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-[#1c1812]">Registration funnel</h2>
        <p className="mb-4 text-xs text-slate-500">{RANGES[range]}. Each step counts people in this range; the % is of the step before.</p>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {funnel.map((f, i) => (
            <li key={f.label} className="relative rounded-xl bg-[#f6efdf] p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">{i + 1}. {f.label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#1c1812]">{f.value.toLocaleString("en-IN")}</p>
              <p className="text-[11px] leading-snug text-slate-500">{f.note}</p>
              {i > 0 && <p className="mt-1.5 text-xs font-bold tabular-nums text-[#0f6b63]">{pct(f.value, funnel[i - 1].value)} of {funnel[i - 1].label.toLowerCase()}</p>}
            </li>
          ))}
        </ol>
      </section>

      {/* page views per day */}
      <section className={`${CARD} p-5 break-inside-avoid`}>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#1c1812]">Page views per day</h2>
          <p className="text-xs text-slate-500">Hover a bar for the numbers</p>
        </div>
        {totalViews === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No visits recorded yet in this range. Counting starts from the deploy that added analytics.</p>
        ) : (
          <>
            <div className="relative h-48">
              {/* recessive gridlines at half and full peak */}
              {[1, 0.5].map((f) => (
                <div key={f} className="absolute inset-x-0 border-t border-dashed border-slate-200" style={{ bottom: `${f * 100}%` }}>
                  <span className="absolute -top-2.5 right-0 bg-white pl-1 text-[10px] tabular-nums text-slate-400">{Math.round(peak * f)}</span>
                </div>
              ))}
              <div className="absolute inset-0 flex items-end gap-[2px] pr-8">
                {series.map((d) => (
                  <div key={d.key} className="group relative flex h-full flex-1 items-end" tabIndex={0} aria-label={`${fmtDay(d.key)}: ${d.views} views, ${d.visitors} visitors`}>
                    <div className="w-full rounded-t-[4px] transition-opacity group-hover:opacity-80" style={{ height: `${(d.views / peak) * 100}%`, minHeight: d.views ? 2 : 0, background: BAR }} />
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border-2 border-[#1c1812] bg-white px-2.5 py-1.5 text-xs shadow group-hover:block group-focus:block">
                      <p className="font-bold text-[#1c1812]">{fmtDay(d.key)}</p>
                      <p className="tabular-nums text-slate-600">{d.views} views · {d.visitors} visitors</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex justify-between pr-8 text-[10px] text-slate-500">
              <span>{fmtDay(series[0].key)}</span>
              <span>{fmtDay(series[Math.floor(series.length / 2)].key)}</span>
              <span>{fmtDay(today.key)}</span>
            </div>
          </>
        )}
      </section>

      {/* interest per event */}
      <section className={`${CARD} p-5 break-inside-avoid`}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#1c1812]">Interest per event</h2>
          <p className="text-xs text-slate-500">Event-page visitors vs teams registered ({RANGES[range].toLowerCase()})</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-1.5 pr-3 font-semibold">Event</th>
                <th className="py-1.5 pr-3 font-semibold">Page visitors</th>
                <th className="py-1.5 pr-3 text-right font-semibold">Views</th>
                <th className="py-1.5 pr-3 text-right font-semibold">Teams</th>
                <th className="py-1.5 text-right font-semibold">Teams per 100 visitors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {interest.map((r) => (
                <tr key={r.slug}>
                  <td className="py-1.5 pr-3"><Link href={`/events/${r.slug}`} className="font-semibold text-[#1c1812] hover:text-[#0f6b63] hover:underline">{r.name}</Link></td>
                  <td className="w-[30%] py-1.5 pr-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${(r.visitors / maxInterest) * 100}%`, background: BAR }} /></div>
                      <span className="w-8 text-right tabular-nums text-slate-700">{r.visitors}</span>
                    </div>
                  </td>
                  <td className="py-1.5 pr-3 text-right tabular-nums text-slate-600">{r.views}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums font-semibold text-[#1c1812]">{r.teams}</td>
                  <td className="py-1.5 text-right tabular-nums text-slate-600">{r.visitors ? (r.teams / r.visitors * 100).toFixed(1) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* busiest hours */}
      <section className={`${CARD} p-5 break-inside-avoid`}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#1c1812]">Busiest hours</h2>
          <p className="text-xs text-slate-500">Page views by day and hour (IST), darker = busier · hover a cell</p>
        </div>
        <div className="overflow-x-auto">
          <div className="grid min-w-[40rem] grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-[2px] text-[10px] text-slate-500">
            <span />
            {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center tabular-nums">{h % 3 === 0 ? (h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`) : ""}</span>)}
            {grid.map((row, d) => [
              <span key={`l${d}`} className="self-center font-semibold">{DAYS[d]}</span>,
              ...row.map((n, h) => (
                <span key={`${d}-${h}`} title={`${DAYS[d]} ${h}:00–${h + 1}:00 · ${n} views`} aria-label={`${DAYS[d]} ${h}:00, ${n} views`}
                  className="h-6 rounded-[3px]" style={{ background: n ? BAR : "#f1f5f9", opacity: n ? 0.18 + 0.82 * (n / maxCell) : 1 }} />
              )),
            ])}
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <TopList title="Top pages" rows={pages} empty="No page views yet" label={(r) => r._id} />
        <div className="space-y-5">
          <TopList title="Where visitors come from" rows={refs} empty="No visits from other sites yet (direct visits and searches without a referrer aren't listed)" label={(r) => r._id} by="visitors" />
          <section className={`${CARD} p-5 break-inside-avoid`}>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[#1c1812]">Devices</h2>
            {devices.length === 0 ? <p className="text-sm text-slate-500">No data yet</p> : (
              <ul className="space-y-2">
                {["mobile", "desktop", "tablet"].map((k) => {
                  const n = devices.find((d) => d._id === k)?.views ?? 0;
                  const pct = Math.round((n / devTotal) * 100);
                  return (
                    <li key={k} className="text-sm">
                      <div className="flex justify-between"><span className="capitalize text-[#1c1812]">{k}</span><span className="tabular-nums text-slate-600">{pct}% · {n}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${pct}%`, background: BAR }} /></div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function TopList({ title, rows, empty, label, by = "views" }: { title: string; rows: Row[]; empty: string; label: (r: Row) => string; by?: "views" | "visitors" }) {
  const max = Math.max(1, ...rows.map((r) => r[by]));
  return (
    <section className={`${CARD} p-5 break-inside-avoid`}>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wide text-[#1c1812]">{title}</h2>
        <span className="text-xs text-slate-500">{by === "views" ? "views · visitors" : "visitors"}</span>
      </div>
      {rows.length === 0 ? <p className="text-sm text-slate-500">{empty}</p> : (
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r._id} className="relative overflow-hidden rounded-lg px-2.5 py-1.5 text-sm">
              <div className="absolute inset-y-0 left-0 rounded-lg bg-[#0f6b63]/12" style={{ width: `${(r[by] / max) * 100}%` }} aria-hidden />
              <div className="relative flex justify-between gap-3">
                <span className="min-w-0 truncate font-mono text-[13px] text-[#1c1812]" title={label(r)}>{label(r)}</span>
                <span className="shrink-0 tabular-nums text-slate-600">{by === "views" ? `${r.views} · ${r.visitors}` : r.visitors}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
