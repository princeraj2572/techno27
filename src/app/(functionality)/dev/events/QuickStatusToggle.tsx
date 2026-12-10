"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateEventStatusAction } from "@/features/events/event-actions";
import type { IEvent } from "@/features/events/event.model";
import { ALL_STATUSES, statusDef } from "@/features/events/status-ui";
import { notify } from "@/lib/notify";
import StatusPasswordDialog from "./StatusPasswordDialog";

// Per-event status picker on the dev events list: any status, applied only after the dev admin's password.
export default function QuickStatusToggle({ eventId, eventName, currentStatus }: { eventId: string; eventName: string; currentStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [pending, setPending] = useState<string | null>(null);
  const cur = statusDef(status);

  return (
    <>
      <label className="sr-only" htmlFor={`st-${eventId}`}>Status of {eventName}</label>
      <select
        id={`st-${eventId}`}
        value={status}
        onChange={(e) => setPending(e.target.value)}
        className="shrink-0 cursor-pointer rounded-lg border-2 border-[#1c1812] px-2 py-1 text-xs font-bold"
        style={{ background: cur?.fill ?? "#f6efdf", color: cur?.ink ?? "#1c1812" }}
      >
        {ALL_STATUSES.map((d) => <option key={d.status} value={d.status} style={{ background: "#fff", color: "#1c1812" }}>{d.title}</option>)}
      </select>
      <StatusPasswordDialog
        eventName={eventName} from={status} to={pending} onClose={() => setPending(null)}
        onConfirm={async (password) => {
          const next = pending!;
          await updateEventStatusAction(eventId, next as IEvent["status"], password);
          setStatus(next);
          notify.success("Status changed", `${eventName} is now ${(statusDef(next)?.title ?? next).toLowerCase()}.`);
          router.refresh();
        }}
      />
    </>
  );
}
