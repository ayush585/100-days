import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import ExtLaunchDashboard from "@/components/extlaunch/ExtLaunchDashboard";
import { loadDashboard } from "@/server/load-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const initial = await loadDashboard(userId);
  return <ExtLaunchDashboard initial={initial} />;
}
