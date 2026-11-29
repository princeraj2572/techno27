export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { loadEventGroups } from "@/features/events/event-groups";
import { OPJU_BRANCHES, OPJU_DEPARTMENTS, OPJU_SEMESTERS } from "@/data/opju-academics";
import { TicketTitle } from "@/components/indie/gold-poster";
import ReportBuilder from "../../dev/reports/ReportBuilder";

// Same report builder as the developer dashboard; management can't export payments,
// and can open any report on screen ("View here") with the same filters.
export default async function AdminReportsPage() {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(user.role)) redirect("/dashboard");
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <TicketTitle className="mb-2 text-3xl leading-[1.1] sm:text-5xl">Reports</TicketTitle>
        <p className="text-xs text-[#1c1812]/65">Pick a report and narrow it down. View it here, or download it as an Excel sheet.</p>
      </div>
      <ReportBuilder
        eventGroups={await loadEventGroups()}
        departments={[...OPJU_DEPARTMENTS]} branches={[...OPJU_BRANCHES]} semesters={OPJU_SEMESTERS.map(String)}
        only={["registrations", "event-participants", "accommodation"]}
        viewBase="/admin/reports"
      />
    </div>
  );
}
