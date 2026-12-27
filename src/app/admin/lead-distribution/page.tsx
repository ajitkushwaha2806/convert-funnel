"use client";

import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { LeadDistributionHub } from "@/components/lead-distribution/lead-distribution-hub";

export default function AdminLeadDistributionPage() {
  return (
    <WorkspaceShell>
      <LeadDistributionHub />
    </WorkspaceShell>
  );
}
