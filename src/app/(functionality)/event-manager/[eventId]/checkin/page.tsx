export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { getEventManagerPermissions } from "@/features/management/management-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { Event } from "@/features/events/event.model";
import { Team } from "@/features/teams/team.model";
import { User } from "@/features/users/user.model";
import { CheckIn } from "@/features/checkin/checkIn.model";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import CheckinClient from "./CheckinClient";
import { TicketTitle } from "@/components/indie/gold-poster";

async function getData(eventId: string) {
  await connectToDatabase();

  const event = await Event.findById(eventId).select("name status").lean();
  if (!event) return null;

  const teams = await Team.find({ event: eventId }).lean();
  const allEmails = [...new Set(
    teams.flatMap((t: { leader: string; members: string[] }) => [t.leader, ...t.members])
  )];

  const [users, checkIns] = await Promise.all([
    User.find({ email: { $in: allEmails } })
      .select("email fullName enrollmentNumber participantId role mobileNumber collegeName department program branch year")
      .lean(),
    CheckIn.find({ eventId }).select("userId checkedInAt method").lean(),
  ]);

  const checkInOf = new Map<string, { checkedInAt: string; method: string }>(
    JSON.parse(JSON.stringify(checkIns)).map((c: { userId: string; checkedInAt: string; method: string }) => [String(c.userId), { checkedInAt: c.checkedInAt, method: c.method }])
  );
  const checkedInIds = new Set(checkInOf.keys());

  return {
    event: JSON.parse(JSON.stringify(event)) as { _id: string; name: string; status: string },
    participants: JSON.parse(JSON.stringify(users)).map((u: {
      _id: string; email: string; fullName?: string; role?: string;
      enrollmentNumber?: string; participantId?: string;
    }) => ({
      ...u,
      checkedIn: checkedInIds.has(String(u._id)),
      ...checkInOf.get(String(u._id)),
    })),
    checkedInCount: checkedInIds.size,
  };
}

export default async function EventManagerCheckinPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "EVENT_MANAGER"].includes(user.role)) redirect("/dashboard");

  const { eventId } = await params;

  if (user.role === "EVENT_MANAGER") {
    const { hasAccess } = await getEventManagerPermissions(String(user._id), eventId).catch(() => ({ hasAccess: false }));
    if (!hasAccess) redirect("/event-manager");
  }

  const data = await getData(eventId).catch(() => null);
  if (!data) redirect("/event-manager");

  const { event, participants, checkedInCount } = data;

  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <Link href={`/event-manager/${eventId}`} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0f6b63] transition-colors mb-1 tap-target">
              <ChevronLeft className="h-3.5 w-3.5" /> {event.name}
            </Link>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Check-In</TicketTitle>
            <p className="text-xs text-slate-500 mt-0.5">{participants.length} registered · {checkedInCount} checked in</p>
          </div>
        </div>

        <CheckinClient
          eventId={eventId}
          eventName={event.name}
          initialParticipants={participants}
          totalRegistered={participants.length}
          initialCheckedInCount={checkedInCount}
        />

      </div>
    </div>
  );
}
