"use client";

import { Check } from "lucide-react";
import { STATUS_CHIP, STATUS_STAGES as STAGES, CANCEL_STATUS as CANCEL, statusDef, type StatusDef } from "@/features/events/status-ui";

export default function RegistrationControls({ eventName, status, busy, onChange }: {
  eventName: string; status: string; busy: string; onChange: (status: string, confirmText?: string) => void;
}) {
  const current = statusDef(status);
  const seen = STATUS_CHIP[status]?.text ?? status.replace(/_/g, " ").toLowerCase();

  const card = (d: StatusDef, danger = false) => {
    const on = d.status === status;
    return (
      <button
        key={d.status}
        type="button"
        disabled={on || !!busy}
        aria-pressed={on}
        onClick={() => onChange(d.status, d.confirm && `${d.confirm.replace(/\?$/, "")} for ${eventName}?`)}
        className={`group relative flex flex-col sm:min-h-[5.5rem] items-start gap-1 rounded-xl border-2 border-[#1c1812] p-3 text-left transition disabled:cursor-default ${
          on ? "shadow-[0_3px_0_#1c1812]" : "bg-white shadow-[0_2px_0_#1c1812] hover:-translate-y-0.5 hover:shadow-[0_4px_0_#1c1812] disabled:opacity-50 disabled:hover:translate-y-0"
        } ${danger && !on ? "hover:bg-[#f9dcd5]" : ""}`}
        style={on ? { background: d.fill, color: d.ink } : undefined}
      >
        <span className="flex w-full items-center gap-2">
          <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border-2 border-[#1c1812]" style={{ background: d.fill }} />
          <span className={`text-sm font-bold ${!on && danger ? "text-[#a1001a]" : ""}`}>{busy === d.status ? "Saving…" : on ? d.title : (d.action ?? d.title)}</span>
          {on && <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-current px-1.5 text-[10px] font-bold uppercase"><Check className="h-3 w-3" aria-hidden />Now</span>}
        </span>
        <span className={`text-xs leading-snug ${on ? "opacity-90" : "text-[#1c1812]/70"}`}>{d.does}</span>
      </button>
    );
  };

  return (
    <section aria-labelledby="reg-controls" className="overflow-hidden rounded-2xl border-[3px] border-[#1c1812] bg-white shadow-[0_4px_0_#1c1812]">
      {/* where things stand now */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-[3px] border-[#1c1812] px-5 py-4" style={{ background: current?.fill ?? "#f6efdf", color: current?.ink ?? "#1c1812" }}>
        <div className="min-w-0 basis-full sm:basis-auto sm:flex-1">
          <h2 id="reg-controls" className="text-xs font-bold uppercase tracking-wider opacity-80">Registration</h2>
          <p className="text-2xl font-bold leading-tight">{current?.title ?? status.replace(/_/g, " ").toLowerCase()}</p>
          <p className="mt-0.5 text-sm opacity-90">{current?.does}</p>
        </div>
        <p className="rounded-full border-2 border-current px-3 py-1 text-xs font-bold">Participants see “{seen}”</p>
      </div>

      {/* every status, in order */}
      <div className="space-y-4 px-5 py-4">
        {STAGES.map((stage) => (
          <div key={stage.name}>
            <h3 className="mb-2 text-xs font-bold text-[#1c1812]/65">{stage.name}</h3>
            <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:grid-cols-3">{stage.items.map((d) => card(d))}</div>
          </div>
        ))}
      </div>

      {/* the one you can't easily undo, kept apart */}
      <div className="border-t-2 border-dashed border-[#a1001a]/40 bg-[#fdf1ee] px-5 py-4">
        <h3 className="mb-2 text-xs font-bold text-[#a1001a]">If the event won&apos;t happen</h3>
        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:grid-cols-3">{card(CANCEL, true)}</div>
      </div>
    </section>
  );
}
