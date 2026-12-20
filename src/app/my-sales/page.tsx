"use client";

import { MySalesView } from "@/components/analytics/my-sales-view";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";

export default function MySalesPage() {
  return (
    <WorkspaceShell>
      <MySalesView />
    </WorkspaceShell>
  );
}
