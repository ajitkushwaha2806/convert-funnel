"use client";

import { ServicesView } from "@/components/pages/services";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";

export default function ServicesPage() {
  return (
    <WorkspaceShell>
      <ServicesView />
    </WorkspaceShell>
  );
}
