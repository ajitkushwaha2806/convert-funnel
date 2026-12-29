"use client";

import { useRouter } from "next/navigation";
import { SalesAnalyticsView } from "@/components/analytics/sales-analytics-view";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";

export default function AdminAnalyticsPage() {
  const router = useRouter();

  return (
    <WorkspaceShell>
      <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/70 dark:border-zinc-800 p-3 sm:p-4">
        <section aria-label="Sales Analytics Intelligence">
          <SalesAnalyticsView onNavigateToLeads={() => router.push("/leads")} />
        </section>
      </div>
    </WorkspaceShell>
  );
}
