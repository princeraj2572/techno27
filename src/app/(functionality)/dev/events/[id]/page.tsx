export const dynamic = "force-dynamic";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { getEventByIdAction } from "@/features/events/event-actions";
import { getEventManagerForEvent } from "@/features/management/management-actions";
import EventDetailClient, { type EMData } from "./EventDetailClient";

export default async function DevEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");
  const { id } = await params;
  const [event, em, faculty] = await Promise.all([
    getEventByIdAction(id).catch(() => null),
    getEventManagerForEvent(id).catch(() => null),
    getEventManagerForEvent(id, true).catch(() => null),
  ]);
  if (!event) notFound();
  return <EventDetailClient initialEvent={event} initialEm={em as EMData | null} initialFaculty={faculty as EMData | null} />;
}
