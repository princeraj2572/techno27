"use client";
import { useState } from "react";
import { updateEventStatusAction } from "@/features/events/event-actions";
import { notify, reason } from "@/lib/notify";

interface Props {
  eventId: string;
  currentStatus: string;
}

export default function QuickStatusToggle({ eventId, currentStatus }: Props) {
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);

  const isOpen = status === "REGISTRATION_OPEN";

  const toggle = async () => {
    const next = isOpen ? "REGISTRATION_CLOSED" : "REGISTRATION_OPEN";
    setLoading(true);
    try {
      await updateEventStatusAction(eventId, next as import("@/features/events/event.model").IEvent["status"]);
      setStatus(next);
      notify.success(next === "REGISTRATION_OPEN" ? "Registration opened" : "Registration closed");
    } catch (e) {
      notify.error("Couldn't change registration", reason(e, "Try again."));
    } finally {
      setLoading(false);
    }
  };

  if (["COMPLETED", "CANCELLED", "EVENT_LIVE"].includes(status)) return null;

  return (
    <button
      onClick={(e) => { e.preventDefault(); toggle(); }}
      disabled={loading}
      className={`text-[10px] font-semibold px-2 py-1 rounded-lg border transition-colors disabled:opacity-50 shrink-0 ${
        isOpen
          ? "bg-[#d9efe9] text-[#0f6b63] border-[#0f6b63]/40 hover:bg-[#d9efe9]"
          : "bg-[#f6efdf] text-[#1c1812]/65 border-[#1c1812]/20 hover:bg-[#f6efdf] hover:text-[#0f6b63] hover:border-[#1c1812]/30"
      }`}
    >
      {loading ? "..." : isOpen ? "Close reg." : "Open reg."}
    </button>
  );
}
