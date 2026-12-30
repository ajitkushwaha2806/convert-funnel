import { isNativeCapacitorDialer, placeNativeCall } from "@/lib/capacitor-dialer";

export async function triggerLeadCall(params: {
  leadId: string;
  phone: string;
  restaurantName?: string;
  organisationId?: string;
}): Promise<{ ok: boolean; mode: "native" | "remote"; error?: string }> {
  const cleanPhone = (params.phone || "").replace(/[^0-9+]/g, "");
  if (!cleanPhone) {
    return { ok: false, mode: "remote", error: "No valid phone number" };
  }

  if (isNativeCapacitorDialer()) {
    const placed = await placeNativeCall(cleanPhone, params.leadId);
    if (!placed && typeof window !== "undefined") {
      window.location.href = `tel:${cleanPhone}`;
    }
    return { ok: true, mode: "native" };
  }

  try {
    const res = await fetch("/api/calls/commands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leadId: params.leadId,
        phone: cleanPhone,
        restaurantName: params.restaurantName || "",
        organisationId: params.organisationId,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return {
        ok: false,
        mode: "remote",
        error: data?.error || "Failed to send call to mobile app",
      };
    }
    return { ok: true, mode: "remote" };
  } catch {
    return { ok: false, mode: "remote", error: "Network error sending call" };
  }
}
