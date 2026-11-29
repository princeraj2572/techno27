export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { ArrowLeft, Phone, Users } from "lucide-react";
import Link from "next/link";
import { TicketTitle } from "@/components/indie/gold-poster";

// Placeholder data only — replace with real conveners before the fest.
const DEPARTMENTS = [
  "Information, Publicity & Invitation",
  "Design, Print & Media",
  "Registration & Reception",
  "Accommodation",
  "Stage, Light, Sound & Stall",
  "Catering",
  "Venue Preparation",
  "Transportation",
  "Hospitality",
  "Website Maintenance",
  "Sponsorship",
  "Certificate & Prize",
  "Discipline",
  "Stationery & Logistics",
  "Health & First Aid",
].map((department, i) => ({
  department,
  convener: { name: "Convener Name", phone: `+91 90000 000${String(i + 1).padStart(2, "0")}` },
  coConvener: { name: "Co-Convener Name", phone: `+91 80000 000${String(i + 1).padStart(2, "0")}` },
}));

function Person({ role, name, phone }: { role: string; name: string; phone: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-[#1c1812]/65">{role}</p>
      <p className="text-sm font-semibold text-[#1c1812] truncate">{name}</p>
      <p className="text-xs text-[#1c1812]/65 flex items-center gap-1 mt-0.5">
        <Phone className="h-3 w-3" /> {phone}
      </p>
    </div>
  );
}

export default async function AdminTeamPage() {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(user.role)) redirect("/dashboard");

  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div>
          <Link href="/admin" className="text-xs text-[#0f6b63] hover:text-[#0f6b63] font-medium flex items-center gap-1 mb-3 tap-target">
            <ArrowLeft className="h-3 w-3" /> Management
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0f6b63] flex items-center justify-center">
              <Users className="h-4 w-4 text-white" />
            </div>
            <div>
              <TicketTitle className="mb-2 text-3xl leading-[1.1] break-words sm:text-5xl">Team Behind Techno-aiMBiAtion</TicketTitle>
              <p className="text-xs text-[#1c1812]/65 mt-0.5">Conveners &amp; co-conveners by department</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DEPARTMENTS.map((d) => (
            <div key={d.department} className="bg-white border-[3px] border-[#1c1812] shadow-[0_4px_0_#1c1812] rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-[#1c1812]">{d.department}</p>
              <div className="grid grid-cols-2 gap-3">
                <Person role="Convener" name={d.convener.name} phone={d.convener.phone} />
                <Person role="Co-Convener" name={d.coConvener.name} phone={d.coConvener.phone} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
