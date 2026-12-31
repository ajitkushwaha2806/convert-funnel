"use client";
import { SectionHeader } from "@/components/global";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { DOWNLOADS_COPY, DOWNLOAD_ITEMS, DownloadCard } from "@/components/pages/downloads";

export default function DownloadsPage() {
  return (
    <WorkspaceShell>
      <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 rounded-sm overflow-hidden">
        <SectionHeader
          title={DOWNLOADS_COPY.SECTION_TITLE}
          className="px-2 pt-2 pb-1"
        />

        <div className="p-2 grid grid-cols-1 md:grid-cols-2 gap-2">
          {DOWNLOAD_ITEMS.map((item) => (
            <DownloadCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </WorkspaceShell>
  );
}
