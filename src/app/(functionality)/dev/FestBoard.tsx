"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { setFestStatusAction } from "@/features/events/event-actions";
import type { IEvent } from "@/features/events/event.model";
import type { FestRow } from "@/features/management/dev-overview";
import { statusDef } from "@/features/events/status-ui";
import { notify, reason } from "@/lib/notify";

// Split-flap words, the same look as the public schedule's departures board; colours are the shared status colours.
const WORD: Record<string, string> = {
  REGISTRATION_OPEN: "OPEN", REGISTRATION_CLOSED: "CLOSED", TEMPORARILY_CLOSED: "PAUSED", EVENT_LIVE: "LIVE",
  COMPLETED: "DONE", CANCELLED: "CANCEL", UPCOMING: "SOON", DRAFT: "DRAFT", ARCHIVED: "ARCHIV",
};
const flapOf = (status: string) => {
  const d = statusDef(status);
  return d ? { word: WORD[status] ?? d.title.toUpperCase().slice(0, 6), tile: d.fill, ink: d.ink } : { word: "MIXED", tile: "#f6efdf", ink: "#1c1812" };
};

function Flap({ status }: { status: string }) {
  const f = flapOf(status);
  return (
    <span className="flex gap-[2px] font-mono text-sm font-bold" aria-label={f.word.toLowerCase()}>
      {f.word.padEnd(6, " ").split("").map((c, i) => (
        <span key={i} aria-hidden className="relative grid h-7 w-[1.15rem] place-items-center rounded-[3px] border border-[#1c1812] after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-black/30"
          style={{ background: c === " " ? "#e9dfc8" : f.tile, color: f.ink }}>
          {c}
        </span>
      ))}
    </span>
  );
}

/** What the fest's one button does next, or null when the fest is finished. */
function nextMove(status: string): { label: string; to: IEvent["status"] } | null {
  if (status === "COMPLETED" || status === "CANCELLED") return null;
  return status === "REGISTRATION_OPEN" ? { label: "Close", to: "REGISTRATION_CLOSED" } : { label: "Open", to: "REGISTRATION_OPEN" };
}

// `readOnly`: no open/close buttons (management can see status but only developers change it).
export default function FestBoard({ fests, readOnly = false, eventHref = (id: string) => `/dev/events/${id}` }: { fests: FestRow[]; readOnly?: boolean; eventHref?: (id: string) => string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const most = Math.max(1, ...fests.map((f) => f.registered));

  const move = async (fest: FestRow, to: IEvent["status"], label: string) => {
    const n = fest.events.length;
    if (!confirm(`${label} registration for ${n === 1 ? fest.name : `all ${n} ${fest.name} events`}?`)) return;
    setBusy(fest.key);
    try {
      const { updated } = await setFestStatusAction(fest.key, to);
      notify.success(`${fest.name} ${to === "REGISTRATION_OPEN" ? "opened" : "closed"}`, `Registration is ${to === "REGISTRATION_OPEN" ? "open" : "closed"} for ${updated} event${updated === 1 ? "" : "s"}.`);
      router.refresh();
    } catch (e) {
      notify.error(`Couldn't ${label.toLowerCase()} ${fest.name}`, reason(e, "Try again."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border-[3px] border-[#1c1812] bg-white shadow-[0_4px_0_#1c1812]">
      <ul className="divide-y-2 divide-[#1c1812]/10">
        {fests.map((f) => {
          const m = readOnly ? null : nextMove(f.status);
          return (
            <li key={f.key}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3 hover:bg-[#f6efdf] sm:grid-cols-[minmax(9rem,1.2fr)_auto_minmax(6rem,1fr)_auto] [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-2">
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#1c1812]/50 transition-transform group-open:rotate-180" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-[#1c1812]">{f.name}</span>
                      <span className="block text-xs text-[#1c1812]/65">{f.events.length} event{f.events.length === 1 ? "" : "s"}</span>
                    </span>
                  </span>
                  <Flap status={f.status} />
                  <span className="col-span-2 flex items-center gap-2 sm:col-span-1">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#efe4cc]">
                      <span className="block h-full rounded-full bg-[#0f6b63]" style={{ width: `${(f.registered / most) * 100}%` }} />
                    </span>
                    <span className="w-16 text-right text-sm font-bold tabular-nums text-[#1c1812]">{f.registered} <span className="text-xs font-normal text-[#1c1812]/65">teams</span></span>
                  </span>
                  {m ? (
                    <button
                      type="button"
                      disabled={busy === f.key}
                      onClick={(e) => { e.preventDefault(); move(f, m.to, m.label); }}
                      className={`col-start-2 row-start-1 h-9 rounded-xl border-2 border-[#1c1812] px-4 text-sm font-bold shadow-[0_2px_0_#1c1812] transition active:translate-y-0.5 active:shadow-none disabled:opacity-50 sm:col-start-auto sm:row-start-auto ${
                        m.to === "REGISTRATION_OPEN" ? "bg-[#0f6b63] text-white hover:bg-[#0b4f49]" : "bg-white text-[#1c1812] hover:bg-[#f6efdf]"
                      }`}
                    >
                      {busy === f.key ? "Saving…" : m.label}
                    </button>
                  ) : <span className="hidden sm:block" />}
                </summary>
                <ul className="border-t-2 border-dashed border-[#1c1812]/15 bg-[#f6efdf] px-4 py-2">
                  {f.events.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 py-1.5 text-sm">
                      <Link href={eventHref(e.id)} className="min-w-0 flex-1 truncate font-semibold text-[#0f6b63] hover:underline">{e.name}</Link>
                      <span className="text-xs font-bold uppercase text-[#1c1812]/65">{(statusDef(e.status)?.title ?? e.status).toLowerCase()}</span>
                      <span className="w-28 text-right text-xs tabular-nums text-[#1c1812]/75">{e.registered} team{e.registered === 1 ? "" : "s"}{e.max ? ` · ${e.max} places` : ""}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
