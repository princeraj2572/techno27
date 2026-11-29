export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import { loadEventGroups } from "@/features/events/event-groups";
import { OPJU_BRANCHES, OPJU_DEPARTMENTS, OPJU_SEMESTERS } from "@/data/opju-academics";
import { TicketTitle } from "@/components/indie/gold-poster";
import ReportBuilder from "./ReportBuilder";

export default async function DevReportsPage() {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <TicketTitle className="mb-2 text-3xl leading-[1.1] sm:text-5xl">Reports</TicketTitle>
        <p className="text-xs text-[#1c1812]/65">Pick a report, narrow it down, and download it as an Excel sheet.</p>
      </div>
      <ReportBuilder eventGroups={await loadEventGroups()} departments={[...OPJU_DEPARTMENTS]} branches={[...OPJU_BRANCHES]} semesters={OPJU_SEMESTERS.map(String)} />
    </div>
  );
}
