"use client";

import { MembersView } from "@/components/members/members-view";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";

export default function AdminMembersPage() {
  return (
    <WorkspaceShell>
      <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/70 dark:border-zinc-800 p-3 sm:p-4">
        <section aria-label="Organization Members">
          <MembersView />
        </section>
      </div>
    </WorkspaceShell>
  );
}
