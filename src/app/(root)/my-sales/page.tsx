"use client";

import { MySalesView } from "@/components/pages/my-sales";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";

export default function MySalesPage() {
  return (
    <WorkspaceShell>
      <MySalesView />
    </WorkspaceShell>
  );
}
