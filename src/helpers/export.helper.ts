import { Lead } from "@/components/pages/leads/leads.types";
import { STATUS_CONFIG, SERVICES_CONFIG } from "@/constants/lead.constants";

/**
 * Convert leads array to CSV with UTF-8 BOM for full Microsoft Excel / Google Sheets compatibility
 */
export function convertLeadsToCSV(leads: Lead[]): string {
  const headers = [
    "Restaurant / Company",
    "Contact Person",
    "Phone Number",
    "City",
    "Email",
    "Pipeline Status",
    "Services Opted",
    "Deal Amount (INR)",
    "Received Amount (INR)",
    "Pending Amount (INR)",
    "Payment Status",
    "Payment Due Date",
    "Customer Budget (INR)",
    "Service Charge (INR)",
    "Trust Issue Reason",
    "Not Interested Reason",
    "Notes / Latest Update",
    "Lead Source",
    "Created Date",
  ];

  const escapeCSV = (val: unknown): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = leads.map((l) => {
    const statusMeta = STATUS_CONFIG[l.status] || { label: l.status };
    const servicesList = (l.services || [])
      .map((s) => SERVICES_CONFIG[s]?.label || s)
      .join("; ");
    const dueDate = l.paymentDueDate
      ? new Date(l.paymentDueDate).toLocaleDateString("en-IN")
      : "";
    const createdDate = l.createdAt
      ? new Date(l.createdAt).toLocaleString("en-IN")
      : "";

    return [
      escapeCSV(l.restaurantName || l.company || l.name),
      escapeCSV(l.name),
      escapeCSV(l.phone),
      escapeCSV(l.city),
      escapeCSV(l.email || ""),
      escapeCSV(statusMeta.label),
      escapeCSV(servicesList),
      escapeCSV(l.dealAmount || 0),
      escapeCSV(l.receivedAmount || 0),
      escapeCSV(l.pendingAmount || 0),
      escapeCSV(l.paymentStatus || "unpaid"),
      escapeCSV(dueDate),
      escapeCSV(l.customerBudget || 0),
      escapeCSV(l.serviceCharge || 0),
      escapeCSV(l.trustIssueReason || ""),
      escapeCSV(l.notInterestedReason || ""),
      escapeCSV(l.notes || ""),
      escapeCSV(l.source || "website"),
      escapeCSV(createdDate),
    ].join(",");
  });

  // Prepend UTF-8 Byte Order Mark (\uFEFF) for Excel compatibility
  return "\uFEFF" + [headers.map(escapeCSV).join(","), ...rows].join("\r\n");
}

/**
 * Trigger browser file download
 */
export function downloadFile(content: string, filename: string, type: "csv" | "json") {
  const mimeType = type === "csv" ? "text/csv;charset=utf-8;" : "application/json;charset=utf-8;";
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

