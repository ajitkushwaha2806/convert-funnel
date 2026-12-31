"use client";

import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { LeadDistributionHub } from "@/components/pages/lead-distribution/lead-distribution-hub";

export default function AdminLeadDistributionPage() {
  return (
    <WorkspaceShell>
      <LeadDistributionHub />
    </WorkspaceShell>
  );
}
