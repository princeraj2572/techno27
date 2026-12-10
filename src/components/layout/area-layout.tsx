import type { ReactNode } from "react";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { ManagementAssignment } from "@/features/management/managementAssignment.model";
import RailFrame, { type Area, type RailEvent } from "./rail-frame";

/** An event manager's competitions, for the side panel (the dev admin sees all 39, so they keep the plain menu). */
async function managerEvents(userId: string): Promise<RailEvent[]> {
  await connectToDatabase();
  const a = await ManagementAssignment.findOne({ userId, isActive: true }).populate("eventIds", "name").lean();
  return ((a?.eventIds ?? []) as unknown as { _id: unknown; name: string }[]).map((e) => ({ id: String(e._id), name: e.name }));
}

/** Server wrapper for every logged-in area's layout: loads the signed-in user once and renders the shared rail. */
export default async function AreaLayout({ area, children }: { area: Area; children: ReactNode }) {
  const user = await getUser();
  // Middleware already redirects signed-out visitors; this only guards against a deleted/expired account.
  const rail = {
    name: user?.fullName?.split(" ")[0] ?? "Guest",
    role: user?.role ?? "",
    participantId: user?.participantId || undefined,
  };
  const events = area === "event-manager" && user?.role === "EVENT_MANAGER" ? await managerEvents(String(user._id)).catch(() => []) : undefined;
  return <RailFrame area={area} user={rail} events={events}>{children}</RailFrame>;
}
