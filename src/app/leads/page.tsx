"use client";

import { useState } from "react";
import { LeadTable } from "@/components/pages/leads";
import { AddLeadModal } from "@/components/pages/leads/components/add-lead-modal";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { Lead } from "@/components/pages/leads/leads.types";
import { formatINR } from "@/components/pages/leads/constants/lead-table.constants";

export default function Home() {
  const [notification, setNotification] = useState<{
    message: string;
    type: "info" | "success" | "destructive";
  } | null>(null);
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  const handleLeadCreated = (lead: Lead) => {
    setTableRefreshKey((k) => k + 1);
    setNotification({
      message: `🎉 Restaurant "${lead.restaurantName}" successfully registered! Lead transaction history created.`,
      type: "success",
    });
  };

  const handleLeadAction = (action: string, lead: Lead) => {
    switch (action) {
      case "converted":
        setNotification({
          message: `Deal closed! ${lead.restaurantName || lead.name} converted with ${formatINR(
            lead.dealAmount
          )} (Received: ${formatINR(lead.receivedAmount)}, Pending: ${formatINR(
            lead.pendingAmount
          )}). Payment reminder scheduled for ${
            lead.paymentDueDate ? new Date(lead.paymentDueDate).toLocaleDateString("en-IN") : "today"
          }.`,
          type: "success",
        });
        break;
      case "not_interested":
        setNotification({
          message: `${lead.restaurantName || lead.name} marked as Not Interested (Reason: ${
            lead.notInterestedReason || "General"
          }).`,
          type: "destructive",
        });
        break;
      case "status_change":
        setNotification({
          message: `Status updated for ${lead.restaurantName || lead.name} to ${lead.status}.`,
          type: "info",
        });
        break;
      case "view":
        setNotification({
          message: `Viewing details for ${lead.restaurantName} (${lead.name})`,
          type: "info",
        });
        break;
      case "edit":
        setNotification({
          message: `✅ Saved updates for ${lead.restaurantName || lead.name}.`,
          type: "success",
        });
        break;
      case "toggle_work_done":
        setNotification({
          message: lead.workDone
            ? `✅ Work marked as Done for ${lead.restaurantName || lead.name}!`
            : `🔄 Work marked as In Progress for ${lead.restaurantName || lead.name}.`,
          type: lead.workDone ? "success" : "info",
        });
        break;
      case "delete":
        setNotification({
          message: `Lead ${lead.restaurantName || lead.name} deleted.`,
          type: "destructive",
        });
        break;
      default:
        break;
    }

    setTimeout(() => {
      setNotification((curr) =>
        curr?.message.includes(lead.restaurantName || lead.name) ? null : curr
      );
    }, 6000);
  };

  return (
    <WorkspaceShell
      notification={notification}
      onDismissNotification={() => setNotification(null)}
      onLeadCreated={handleLeadCreated}
    >
      <section aria-label="Restaurant Leads Table">
        <LeadTable
          onLeadAction={handleLeadAction}
          refreshTrigger={tableRefreshKey}
          onAddLead={() => setIsAddLeadOpen(true)}
        />
      </section>

      <AddLeadModal
        isOpen={isAddLeadOpen}
        onClose={() => setIsAddLeadOpen(false)}
        onSuccess={handleLeadCreated}
      />
    </WorkspaceShell>
  );
}
