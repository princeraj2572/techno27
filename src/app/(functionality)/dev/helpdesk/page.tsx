export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import HelpDeskView from "@/components/helpdesk/HelpDeskView";

export default async function DevHelpDeskPage({ searchParams }: { searchParams: Promise<{ tab?: string; topic?: string }> }) {
  const user = await getUser();
  if (!user || user.role !== "DEV_ADMIN") redirect("/dashboard");
  return <HelpDeskView base="/dev/helpdesk" searchParams={searchParams} />;
}
