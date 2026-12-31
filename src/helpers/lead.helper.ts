import { PaymentStatus } from "@/components/pages/leads/leads.types";

/**
 * Lead business logic helpers
 */

export function calculatePaymentStatus(
  dealAmount: number,
  receivedAmount: number
): PaymentStatus {
  if (dealAmount <= 0) return "unpaid";
  if (receivedAmount >= dealAmount) return "paid";
  if (receivedAmount > 0) return "partial";
  return "unpaid";
}

export function calculatePendingAmount(
  dealAmount: number,
  receivedAmount: number
): number {
  return Math.max(0, (dealAmount || 0) - (receivedAmount || 0));
}

export function validatePhone(phone: string): boolean {
  // Accepts standard Indian 10-digit mobile or with +91 prefix
  const cleaned = phone.replace(/\D/g, "");
  return cleaned.length === 10 || (cleaned.length === 12 && cleaned.startsWith("91"));
}

export function validateEmail(email: string): boolean {
  if (!email) return true; // Email is often optional for local restaurants
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function getInitials(name: string): string {
  if (!name) return "L";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getWhatsAppUrl(phone: string): string {
  if (!phone) return "https://wa.me";
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    digits = "91" + digits;
  }
  return `https://wa.me/${digits}`;
}
