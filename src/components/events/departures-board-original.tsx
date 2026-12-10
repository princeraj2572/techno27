"use client";

import { useState } from "react";
import { display } from "@/components/indie";
import type { ScheduleDay, ScheduleKind } from "@/data/schedule";

// The original (Oct 2026) /schedule board: dark maroon departures board with the days and filters in a side column.
// Updated for the official data: 12-hour times, a Special filter, long names wrap instead of being cut off.
// category colours, lightened from the site's category dots so they read on the dark board
const KIND_TEXT: Record<ScheduleKind, string> = {
  Technical: "#60a5fa", Cultural: "#ff6fb5", Management: "#4ade80", Fun: "#fb923c", Special: "#c084fc", General: "#cbd5e1",
};
const time12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

const FILTERS: { label: "All" | ScheduleKind; cls: string }[] = [
  { label: "All", cls: "bg-[#1a0604] text-[#ffd60a]" },
  { label: "Technical", cls: "bg-[#f5c928] text-[#3a0808]" },
  { label: "Cultural", cls: "bg-[#7a1c1c] text-[#ffd60a]" },
  { label: "Management", cls: "bg-[#f5edd8] text-[#3a0808]" },
  { label: "Fun", cls: "bg-[#3a0808] text-[#ffd60a]" },
  { label: "Special", cls: "bg-[#ff2e93] text-white" },
];

export function OriginalDeparturesBoard({ days }: { days: ScheduleDay[] }) {
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState<"All" | ScheduleKind>("All");
  const rows = days[day].items.filter((i) => filter === "All" || i.kind === filter);

  return (
    <div className="grid gap-4 md:grid-cols-[200px_1fr]">
      {/* date notes + filters */}
      <div className="space-y-4">
        <div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible" role="tablist" aria-label="Festival days">
          {days.map((d, i) => (
            <button
              key={d.label}
              role="tab"
              aria-selected={day === i}
              onClick={() => setDay(i)}
              className={`shrink-0 border-2 border-black px-4 py-2 text-left shadow-[3px_3px_0_0_#000] transition ${
                day === i ? "bg-[#ffd60a] -rotate-1 text-[#3a0808]" : "bg-[#f5edd8] hover:-translate-y-0.5 text-[#3a0808]"
              }`}
            >
              <span className="block text-sm font-bold uppercase tracking-wider">{d.label}</span>
              <span className="block text-xs opacity-70">{d.date}</span>
            </button>
          ))}
        </div>
        <div className="hidden md:flex flex-col gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              onClick={() => setFilter(f.label)}
              aria-pressed={filter === f.label}
              className={`px-3 py-1.5 text-sm font-bold uppercase tracking-widest border-2 border-black transition ${f.cls} ${filter === f.label ? "ring-4 ring-white/60" : "opacity-80 hover:opacity-100"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* the board */}
      <div className="rounded-lg border-4 border-black bg-[#2a0b06] shadow-[6px_6px_0_0_#000] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#f5c928]/25 bg-[#1a0604] px-4 py-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-white/80">Departures</p>
            <p className="text-sm font-bold uppercase tracking-widest text-white">Techno Junction · All lines</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-[0.3em] text-white/80">{days[day].label}</p>
            <p className={`text-xl text-[#ffd60a] ${display.className}`}>{days[day].date}</p>
          </div>
        </div>

        {/* mobile filters */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#f5edd8]/15 px-3 py-2 md:hidden">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              onClick={() => setFilter(f.label)}
              className={`shrink-0 px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${f.cls} ${filter === f.label ? "ring-2 ring-white/70" : "opacity-70"}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="hidden sm:grid grid-cols-[84px_1fr_auto] gap-x-3 px-4 py-2 text-[10px] uppercase tracking-[0.25em] text-white/80 border-b border-[#f5edd8]/15">
          <span>Start</span><span>Event</span><span className="text-right">Platform</span>
        </div>
        <ul className="divide-y divide-[#f5edd8]/12">
          {rows.map((r) => (
            <li key={r.time + r.title} className="grid grid-cols-[76px_1fr] items-start gap-x-3 px-4 py-3 sm:grid-cols-[84px_1fr_auto] sm:items-center">
              <span className="whitespace-nowrap text-base font-bold text-white tabular-nums sm:text-lg">{time12(r.time)}</span>
              <span className="min-w-0">
                <span className="block text-base font-bold uppercase leading-tight tracking-wide text-white sm:text-lg">{r.title}</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest" style={{ color: KIND_TEXT[r.kind] }}><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: KIND_TEXT[r.kind] }} />{r.kind}</span>
                {/* phones: venue under the name */}
                <span className="mt-1 block text-xs font-bold uppercase tracking-wider text-white/85 sm:hidden">📍 {r.venue}</span>
              </span>
              <span className="hidden border border-[#f5c928]/60 px-2 py-0.5 text-right text-xs font-bold uppercase tracking-wider text-white sm:block">{r.venue}</span>
            </li>
          ))}
          {rows.length === 0 && <li className="px-4 py-8 text-center text-white/80 uppercase tracking-widest text-sm">No departures on this line today</li>}
        </ul>
      </div>
    </div>
  );
}
