// Events grouped under their fest (website order), for event pickers in reports. Server-only helper.
import { getAllEventsAction } from "@/features/events/event-actions";
import { ALL_EVENTS } from "@/features/events/data/all-events";
import type { EventGroup } from "@/app/(functionality)/dev/reports/ReportBuilder";

export async function loadEventGroups(): Promise<EventGroup[]> {
  const events: { _id: string; name: string; mainEvent?: string }[] = await getAllEventsAction().catch(() => []);
  const groups: EventGroup[] = [];
  for (const fest of [...ALL_EVENTS.map((e) => e.slug), ""]) {
    const list = events.filter((e) => (fest ? e.mainEvent === fest : !ALL_EVENTS.some((f) => f.slug === e.mainEvent)));
    if (list.length) groups.push({ fest: ALL_EVENTS.find((f) => f.slug === fest)?.name ?? "Other", events: list.map((e) => ({ id: e._id, name: e.name })) });
  }
  return groups;
}
