"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";
import { updateAllEventsStatusAction } from "@/features/events/event-actions";
import type { IEvent } from "@/features/events/event.model";
import { ALL_STATUSES, statusDef } from "@/features/events/status-ui";
import { notify } from "@/lib/notify";
import StatusPasswordDialog from "./StatusPasswordDialog";

// Sets every event to one status at once (open all, close all, pause all...), after the dev admin's password.
export default function AllEventsStatus({ total, counts }: { total: number; counts: Record<string, number> }) {
  const router = useRouter();
  const [choice, setChoice] = useState("REGISTRATION_OPEN");
  const [pending, setPending] = useState<string | null>(null);
  const already = counts[choice] ?? 0;

  return (
    <section aria-labelledby="all-ev" className="rounded-2xl border-[3px] border-[#1c1812] bg-white px-4 py-3.5 shadow-[0_4px_0_#1c1812]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id="all-ev" className="flex items-center gap-1.5 text-sm font-bold text-[#1c1812]"><Layers className="h-4 w-4" aria-hidden />All events</h2>
        <p className="text-xs text-[#1c1812]/65">
          {ALL_STATUSES.filter((d) => counts[d.status]).map((d) => `${counts[d.status]} ${d.title.toLowerCase()}`).join(" · ") || "No events"}
        </p>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label htmlFor="all-ev-st" className="text-xs font-semibold text-[#1c1812]/75">Set all to</label>
          <select id="all-ev-st" value={choice} onChange={(e) => setChoice(e.target.value)} className="h-9 rounded-lg border-2 border-[#1c1812] bg-white px-2 text-sm font-bold">
            {ALL_STATUSES.map((d) => <option key={d.status} value={d.status}>{d.title}</option>)}
          </select>
          <button
            type="button"
            disabled={!total || already === total}
            onClick={() => setPending(choice)}
            className="h-9 rounded-lg border-2 border-[#1c1812] px-3 text-sm font-bold shadow-[0_2px_0_#1c1812] disabled:opacity-50"
            style={{ background: statusDef(choice)?.fill, color: statusDef(choice)?.ink }}
          >
            Apply to {total - already} event{total - already === 1 ? "" : "s"}
          </button>
        </div>
      </div>
      <StatusPasswordDialog
        eventName={`All ${total} events (${total - already} will change)`} from="Their current status" to={pending} onClose={() => setPending(null)}
        onConfirm={async (password) => {
          const res = await updateAllEventsStatusAction(pending as IEvent["status"], password);
          notify.success("All events updated", `${res.changed} event${res.changed === 1 ? "" : "s"} now ${(statusDef(pending!)?.title ?? pending!).toLowerCase()}.`);
          router.refresh();
        }}
      />
    </section>
  );
}
