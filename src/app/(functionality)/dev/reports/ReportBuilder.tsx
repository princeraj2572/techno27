"use client";

import { useMemo, useState } from "react";
import { Download, Users, CalendarDays, CreditCard, BedDouble, type LucideIcon } from "lucide-react";

export type EventGroup = { fest: string; events: { id: string; name: string }[] };

type FilterKey = "type" | "event" | "department" | "branch" | "semester" | "status" | "gender" | "q";
type Report = { key: string; title: string; about: string; icon: LucideIcon; tint: string; href: string; filters: FilterKey[]; file: string };

// Each report is one of the existing Excel exports (src/app/api/export/*); the filters are the ones that export reads.
const REPORTS: Report[] = [
  { key: "registrations", title: "Participants", about: "Everyone who signed up, with their college details.", icon: Users, tint: "#0f6b63",
    href: "/api/export/registrations", filters: ["type", "event", "department", "branch", "semester", "q"], file: "registrations.xlsx" },
  { key: "event-participants", title: "Event teams", about: "Teams per event with their leader and members.", icon: CalendarDays, tint: "#c8421f",
    href: "/api/export/event-participants", filters: ["event", "q"], file: "event-participants.xlsx" },
  { key: "payments", title: "Payments", about: "External participants, what they owe and what's confirmed.", icon: CreditCard, tint: "#1c1812",
    href: "/api/export/payments", filters: ["status", "q"], file: "payments.xlsx" },
  { key: "accommodation", title: "Accommodation", about: "Stay requests with arrival and departure dates.", icon: BedDouble, tint: "#e9a11a",
    href: "/api/export/accommodation", filters: ["gender", "q"], file: "accommodation.xlsx" },
];

const SEARCH_HINT: Record<string, string> = {
  registrations: "Name, email, mobile or participant ID",
  "event-participants": "Leader or member email",
  payments: "Name or email",
  accommodation: "Name, email or college",
};

const field = "h-10 w-full rounded-xl border-2 border-[#1c1812] bg-white px-3 text-sm text-[#1c1812] focus:outline-none focus:ring-2 focus:ring-[#f5c928]";

// `only`: which reports this area may download (management can't export payments).
// `viewBase`: where this area shows a report on screen (e.g. /admin/reports); adds a "View here" link with the same filters.
export default function ReportBuilder({ eventGroups, departments, branches, semesters, only, viewBase }: {
  eventGroups: EventGroup[]; departments: string[]; branches: string[]; semesters: string[]; only?: string[]; viewBase?: string;
}) {
  const reports = only ? REPORTS.filter((r) => only.includes(r.key)) : REPORTS;
  const [key, setKey] = useState(reports[0].key);
  const [f, setF] = useState<Partial<Record<FilterKey, string>>>({});
  const report = reports.find((r) => r.key === key)!;
  const set = (k: FilterKey, v: string) => setF((p) => ({ ...p, [k]: v }));
  const has = (k: FilterKey) => report.filters.includes(k);
  const eventName = (id?: string) => eventGroups.flatMap((g) => g.events).find((e) => e.id === id)?.name;

  // only the filters this report reads, and only the ones that are set
  const query = useMemo(() => {
    const p = new URLSearchParams(report.filters.flatMap((k) => (f[k]?.trim() ? [[k, f[k]!.trim()]] : [])));
    return p.size ? `?${p}` : "";
  }, [report, f]);
  const url = `${report.href}${query}`;

  // a plain sentence of what the file will contain
  const summary = useMemo(() => {
    const parts: string[] = [];
    if (key === "registrations") parts.push(f.type === "internal" ? "OPJU participants" : f.type === "external" ? "external participants" : "all participants");
    if (key === "event-participants") parts.push("all teams");
    if (key === "payments") parts.push(f.status === "cleared" ? "fully paid external participants" : f.status === "pending" ? "external participants with money still due" : "all external participants");
    if (key === "accommodation") parts.push(f.gender ? `${f.gender.toLowerCase()} stay requests` : "all stay requests");
    if (has("event") && f.event) parts.push(`in ${eventName(f.event)}`);
    if (has("department") && f.department) parts.push(`from ${f.department}`);
    if (has("branch") && f.branch) parts.push(`in ${f.branch}`);
    if (has("semester") && f.semester) parts.push(`in semester ${f.semester}`);
    if (has("q") && f.q?.trim()) parts.push(`matching “${f.q.trim()}”`);
    return parts.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, f]);

  const select = (k: FilterKey, label: string, options: [string, string][], any: string) => has(k) && (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-[#1c1812]/70">{label}</span>
      <select value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} className={field}>
        <option value="">{any}</option>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-5">
      {/* 1. which report */}
      <div role="radiogroup" aria-label="Report" className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
        {reports.map((r) => {
          const on = r.key === key;
          const Icon = r.icon;
          return (
            <button key={r.key} type="button" role="radio" aria-checked={on} onClick={() => { setKey(r.key); setF({}); }}
              className={`flex items-start gap-3 rounded-2xl border-[3px] border-[#1c1812] p-4 text-left transition ${on ? "bg-[#fde9a8] shadow-[0_4px_0_#1c1812]" : "bg-white shadow-[0_2px_0_#1c1812] hover:-translate-y-0.5"}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#1c1812] text-white" style={{ background: r.tint }}><Icon className="h-5 w-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block font-bold text-[#1c1812]">{r.title}</span>
                <span className="block text-sm text-[#1c1812]/70">{r.about}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. narrow it down: only this report's filters */}
      <section aria-labelledby="filters" className="rounded-2xl border-[3px] border-[#1c1812] bg-white p-5 shadow-[0_4px_0_#1c1812]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="filters" className="font-bold text-[#1c1812]">Filters</h2>
          {Object.values(f).some(Boolean) && <button type="button" onClick={() => setF({})} className="text-sm font-semibold text-[#0f6b63] hover:underline">Clear filters</button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {select("type", "Participants", [["internal", "OPJU only"], ["external", "External only"]], "Everyone")}
          {has("event") && (
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#1c1812]/70">Event</span>
              <select value={f.event ?? ""} onChange={(e) => set("event", e.target.value)} className={field}>
                <option value="">All events</option>
                {eventGroups.map((g) => (
                  <optgroup key={g.fest} label={g.fest}>
                    {g.events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {select("department", "Department", departments.map((d) => [d, d]), "Any department")}
          {select("branch", "Branch", branches.map((b) => [b, b]), "Any branch")}
          {select("semester", "Semester", semesters.map((s) => [s, `Semester ${s}`]), "Any semester")}
          {select("status", "Payment", [["pending", "Money still due"], ["cleared", "Fully paid"]], "Everyone")}
          {select("gender", "Gender", [["Male", "Male"], ["Female", "Female"], ["Other", "Other"]], "Everyone")}
          {has("q") && (
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-bold text-[#1c1812]/70">Search</span>
              <input value={f.q ?? ""} onChange={(e) => set("q", e.target.value)} placeholder={SEARCH_HINT[key]} className={field} />
            </label>
          )}
        </div>
      </section>

      {/* 3. what you'll get, then download */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[#1c1812] bg-[#d9efe9] px-5 py-4 shadow-[0_4px_0_#1c1812]">
        <p className="min-w-0 flex-1 text-sm text-[#1c1812]">
          <span className="font-bold">{report.title}:</span> {summary}.
        </p>
        {viewBase && (
          <a href={`${viewBase}/${report.key}${query}`} className="inline-flex h-11 items-center rounded-xl border-2 border-[#1c1812] bg-white px-4 text-sm font-bold text-[#1c1812] shadow-[0_2px_0_#1c1812] hover:bg-[#f6efdf]">
            View here
          </a>
        )}
        <a href={url} download={report.file}
          className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#1c1812] bg-[#0f6b63] px-5 text-sm font-bold text-white shadow-[0_2px_0_#1c1812] hover:bg-[#0b4f49]">
          <Download className="h-4 w-4" aria-hidden /> Download Excel
        </a>
      </div>
    </div>
  );
}
