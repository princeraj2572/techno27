"use client";

import { useState } from "react";
import { seedEventsAction } from "@/features/management/seed-actions";
import { Sprout } from "lucide-react";
import { TicketTitle } from "@/components/indie/gold-poster";
import { notify, reason } from "@/lib/notify";

export default function SeedPage() {
  const [loading, setLoading] = useState<string>("");

  const handleSeedEvents = async () => {
    setLoading("events");
    try {
      const result = await seedEventsAction();
      notify.success("Events loaded", `${result.count} events: ${result.added} added, ${result.updated} updated.`);
    } catch (err: unknown) {
      notify.error("Couldn't load the events", reason(err, "Try again."));
    } finally {
      setLoading("");
    }
  };

  return (
    <div className="">
      <div className="max-w-xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Seed Events</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">Load the fest events into the database</p>
          </div>
        </div>

        {/* Seed events */}
        <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#d9efe9] flex items-center justify-center shrink-0">
              <Sprout className="h-4 w-4 text-[#0f6b63]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1c1812]">Seed fest events</p>
              <p className="text-xs text-[#1c1812]/65 mt-0.5 leading-relaxed">
                Adds every event and competition from the website, with rules and team sizes, with registration not open yet.
                Safe to run again: new events are added and existing ones get the latest rules and team size;
                their status, fees and prizes are not touched.
              </p>
            </div>
          </div>
          <button
            onClick={handleSeedEvents}
            disabled={loading === "events"}
            className="px-4 py-2 rounded-xl border-2 border-[#1c1812] shadow-[0_2px_0_#1c1812] bg-[#0f6b63] text-white text-sm font-bold hover:bg-[#0b4f49] disabled:opacity-50 transition-colors"
          >
            {loading === "events" ? "Seeding..." : "Seed events"}
          </button>
        </div>

      </div>
    </div>
  );
}
