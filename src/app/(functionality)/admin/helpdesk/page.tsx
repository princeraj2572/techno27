export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { getUser } from "@/features/users/user-actions";
import HelpDeskView from "@/components/helpdesk/HelpDeskView";

export default async function AdminHelpDeskPage({ searchParams }: { searchParams: Promise<{ tab?: string; topic?: string }> }) {
  const user = await getUser();
  if (!user || !["DEV_ADMIN", "MANAGEMENT_ADMIN"].includes(user.role)) redirect("/dashboard");
  return <HelpDeskView base="/admin/helpdesk" searchParams={searchParams} />;
}
