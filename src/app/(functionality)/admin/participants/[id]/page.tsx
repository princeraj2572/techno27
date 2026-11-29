export const dynamic = "force-dynamic";
import { redirect, notFound } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/features/users/user.model";
import { Team } from "@/features/teams/team.model";
import { Transaction } from "@/features/payments/transaction.model";
import Image from "next/image";
import { Separator } from "@/components/ui/separator";
import { User as UserIcon, CheckCircle2, Clock } from "lucide-react";
import { TicketTitle } from "@/components/indie/gold-poster";

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
  REGISTRATION_OPEN:   { text: "Open",      color: "text-[#0f6b63]" },
  EVENT_LIVE:          { text: "Live now",  color: "text-[#0f6b63]"  },
  COMPLETED:           { text: "Completed", color: "text-[#1c1812]/65"   },
  CANCELLED:           { text: "Cancelled", color: "text-[#a1001a]"     },
  REGISTRATION_CLOSED: { text: "Closed",    color: "text-[#8a5a00]"   },
  TEMPORARILY_CLOSED:  { text: "Paused",    color: "text-[#c8421f]"  },
};

const STATUS_BORDER: Record<string, string> = {
  REGISTRATION_OPEN:   "border-l-[#0f6b63]",
  EVENT_LIVE:          "border-l-[#0f6b63]",
  COMPLETED:           "border-l-[#1c1812]/30",
  CANCELLED:           "border-l-[#c8421f]",
  REGISTRATION_CLOSED: "border-l-[#e9a11a]",
  TEMPORARILY_CLOSED:  "border-l-[#ff6a00]",
};

function Field({ label, value }: { label: string; value?: unknown }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs text-[#1c1812]/65">{label}</p>
      <p className="text-sm font-medium text-[#1c1812] mt-0.5">{String(value)}</p>
    </div>
  );
}

export default async function AdminParticipantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await getUser();
  if (!viewer || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(viewer.role)) redirect("/dashboard");

  const { id } = await params;
  await connectToDatabase();
  const participant = await User.findById(id).lean();
  if (!participant) notFound();

  const teams = await Team.find({ leader: (participant as { email: string }).email })
    .populate("event", "name status")
    .lean();
  const transactions = await Transaction.find({ userEmail: (participant as { email: string }).email })
    .sort({ createdAt: -1 })
    .lean();

  const p = JSON.parse(JSON.stringify(participant)) as Record<string, unknown>;
  const teamList = JSON.parse(JSON.stringify(teams));
  const txList = JSON.parse(JSON.stringify(transactions));
  const isExternal = p.role === "EXTERNAL_USER";
  const firstName = String(p.fullName).split(" ")[0];

  return (
    <div className="">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-7">

        {/* Header */}
        <div className="flex items-start flex-wrap justify-between gap-x-4 gap-y-3">
          <div>
            <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">{String(p.fullName)}</TicketTitle>
            <p className="text-xs text-[#1c1812]/65 mt-0.5">{String(p.email)}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${
              isExternal ? "bg-[#fdf1c8] text-[#8a5a00] border-[#e9a11a]/50" : "bg-[#d9efe9] text-[#0f6b63] border-[#0f6b63]/40"
            }`}>
              {isExternal ? "External" : "OPJU"}
            </span>
            {p.profilePhotoUrl ? (
              <Image src={String(p.profilePhotoUrl)} alt={String(p.fullName)} width={40} height={40}
                className="rounded-full object-cover ring-2 ring-[#1c1812]/10" unoptimized />
            ) : (
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                isExternal ? "bg-[#e9a11a] text-white" : "bg-[#0f6b63] text-white"
              }`}>
                {firstName[0]?.toUpperCase()}
              </div>
            )}
          </div>
        </div>

        {/* Profile */}
        <div className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-5 py-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-lg bg-[#d9efe9] flex items-center justify-center">
              <UserIcon className="h-3.5 w-3.5 text-[#0f6b63]" />
            </div>
            <p className="text-sm font-semibold text-[#1c1812]">Profile</p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3.5">
            <Field label="Mobile" value={p.mobileNumber} />
            <Field label="Gender" value={p.gender} />
            <Field label="Date of Birth" value={p.dateOfBirth ? new Date(String(p.dateOfBirth)).toLocaleDateString() : undefined} />
            <Field label="Department" value={p.department} />
            <Field label="Program" value={p.program} />
            <Field label="Branch" value={p.branch} />
            <Field label="Year" value={p.year} />
            {isExternal ? (
              <>
                <Field label="College" value={p.collegeName} />
                <Field label="City, State" value={[p.city, p.state].filter(Boolean).join(", ")} />
                <Field label="Participant ID" value={p.participantId} />
                <Field label="Accommodation" value={(p.accommodationNeeded as boolean) ? "Yes" : "No"} />
              </>
            ) : (
              <>
                <Field label="Enrollment No." value={p.enrollmentNumber} />
                <Field label="Semester" value={p.semester} />
                <Field label="Section" value={p.section} />
                <Field label="Resident" value={p.dayScholarOrHosteller} />
              </>
            )}
            <Field label="Emergency Contact" value={p.emergencyContactName} />
            <Field label="Emergency No." value={p.emergencyContactNumber} />
            <Field label="Joined" value={p.createdAt ? new Date(String(p.createdAt)).toLocaleDateString() : undefined} />
          </div>
        </div>

        <Separator />

        {/* Events */}
        <div className="space-y-3">
          <p className="text-sm font-semibold text-[#1c1812]">
            Registered events <span className="text-[#1c1812]/65 font-normal">({teamList.length})</span>
          </p>
          {teamList.length === 0 ? (
            <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-8 text-center">
              <p className="text-sm text-[#1c1812]/65">No event registrations</p>
            </div>
          ) : (
            teamList.map((t: { _id: string; event?: { name: string; status: string }; members: string[] }) => {
              const border = STATUS_BORDER[t.event?.status ?? ""] ?? "border-l-[#1c1812]/20";
              const label  = STATUS_LABEL[t.event?.status ?? ""] ?? { text: t.event?.status?.replace(/_/g, " ") ?? "—", color: "text-[#1c1812]/65" };
              return (
                <div key={t._id} className={`bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] border-l-[6px] ${border} rounded-2xl px-4 py-3.5 flex items-center justify-between`}>
                  <p className="text-sm font-semibold text-[#1c1812]">{t.event?.name ?? "Unknown Event"}</p>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-[#1c1812]/65">{t.members.length} member(s)</span>
                    <span className={`text-xs font-medium ${label.color}`}>{label.text}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Transactions (external only) */}
        {isExternal && (
          <>
            <Separator />
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#1c1812]">
                Transactions <span className="text-[#1c1812]/65 font-normal">({txList.length})</span>
              </p>
              {txList.length === 0 ? (
                <div className="rounded-2xl border-[3px] border-dashed border-[#1c1812]/40 bg-[#f6efdf] py-8 text-center">
                  <p className="text-sm text-[#1c1812]/65">No transactions submitted</p>
                </div>
              ) : (
                txList.map((tx: { _id: string; transactionId: string; currentPayAmount: number; acknowledgementByAdmin: boolean; clearanceApproval: boolean }) => (
                  <div key={tx._id} className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl px-4 py-3.5 flex items-center justify-between">
                    <code className="text-xs font-mono text-[#1c1812]/65">{tx.transactionId}</code>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-[#1c1812]">₹{tx.currentPayAmount}</span>
                      {tx.clearanceApproval ? (
                        <span className="text-xs font-medium text-[#0f6b63] flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Cleared
                        </span>
                      ) : tx.acknowledgementByAdmin ? (
                        <span className="text-xs font-medium text-[#8a5a00] flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> Acknowledged
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#1c1812]/65">Pending</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
}
