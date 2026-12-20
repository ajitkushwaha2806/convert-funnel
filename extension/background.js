// Leadio CRM WhatsApp Capturer — Background Service Worker

const DEFAULT_CRM_URL = "https://leadio.magicscale.in";

function enableSidePanelOnActionClick() {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch(() => {});
  }
}

enableSidePanelOnActionClick();

if (chrome.action && chrome.action.onClicked) {
  chrome.action.onClicked.addListener((tab) => {
    if (tab?.windowId && chrome.sidePanel && chrome.sidePanel.open) {
      chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  enableSidePanelOnActionClick();

if (chrome.action && chrome.action.onClicked) {
  chrome.action.onClicked.addListener((tab) => {
    if (tab?.windowId && chrome.sidePanel && chrome.sidePanel.open) {
      chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
    }
  });
}
  chrome.storage.sync.get(["crmUrl"], (res) => {
    if (!res.crmUrl) {
      chrome.storage.sync.set({ crmUrl: DEFAULT_CRM_URL });
    }
  });
});

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["crmUrl", "organisationId", "organisationName"], (res) => {
      resolve({
        crmUrl: (res.crmUrl || DEFAULT_CRM_URL).trim().replace(/\/+$/, ""),
        organisationId: res.organisationId || "",
        organisationName: res.organisationName || "",
      });
    });
  });
}

async function apiJson(path, options = {}) {
  const { crmUrl } = await getSettings();
  const res = await fetch(`${crmUrl}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data, crmUrl };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "GET_CRM_URL" || request.action === "GET_SETTINGS") {
    getSettings().then((settings) => sendResponse(settings));
    return true;
  }

  if (request.action === "SAVE_SETTINGS") {
    const rawUrl = (request.crmUrl || DEFAULT_CRM_URL).trim().replace(/\/+$/, "");
    const nextData = { crmUrl: rawUrl };
    if (request.organisationId !== undefined) {
      nextData.organisationId = request.organisationId;
    }
    if (request.organisationName !== undefined) {
      nextData.organisationName = request.organisationName;
    }
    chrome.storage.sync.set(nextData, () => {
      getSettings().then((settings) => sendResponse({ success: true, ...settings }));
    });
    return true;
  }

  if (request.action === "AUTH_ME") {
    apiJson("/api/auth/me", { method: "GET", cache: "no-store" })
      .then((r) =>
        sendResponse({
          success: r.ok && Boolean(r.data?.user),
          user: r.data?.user || null,
          status: r.status,
          crmUrl: r.crmUrl,
        })
      )
      .catch((err) =>
        sendResponse({ success: false, user: null, error: err.message })
      );
    return true;
  }

  if (request.action === "AUTH_CHECK_EMAIL") {
    apiJson("/api/auth/check-email", {
      method: "POST",
      body: JSON.stringify({ email: request.email }),
    })
      .then((r) => sendResponse({ success: r.ok, ...r.data, status: r.status }))
      .catch((err) => sendResponse({ success: false, message: err.message }));
    return true;
  }

  if (request.action === "AUTH_LOGIN") {
    apiJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: request.email, password: request.password }),
    })
      .then((r) =>
        sendResponse({
          success: r.ok && r.data?.success !== false,
          ...r.data,
          status: r.status,
        })
      )
      .catch((err) => sendResponse({ success: false, message: err.message }));
    return true;
  }

  if (request.action === "AUTH_OTP_SEND") {
    apiJson("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ email: request.email, purpose: "LOGIN" }),
    })
      .then((r) =>
        sendResponse({
          success: r.ok && r.data?.success !== false,
          ...r.data,
          status: r.status,
        })
      )
      .catch((err) => sendResponse({ success: false, message: err.message }));
    return true;
  }

  if (request.action === "AUTH_OTP_VERIFY") {
    apiJson("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({
        email: request.email,
        otp: request.code,
        purpose: "LOGIN",
      }),
    })
      .then((r) =>
        sendResponse({
          success: r.ok && r.data?.success !== false,
          ...r.data,
          status: r.status,
        })
      )
      .catch((err) => sendResponse({ success: false, message: err.message }));
    return true;
  }

  if (request.action === "AUTH_LOGOUT") {
    apiJson("/api/auth/logout", { method: "POST" })
      .then((r) => {
        chrome.storage.sync.set({ organisationId: "", organisationName: "" }, () => {
          sendResponse({ success: r.ok });
        });
      })
      .catch((err) => sendResponse({ success: false, message: err.message }));
    return true;
  }

  if (request.action === "FETCH_ORGANISATIONS") {
    apiJson("/api/organisations", { method: "GET", cache: "no-store" })
      .then((r) =>
        sendResponse({
          success: r.ok,
          organisations: r.data?.organisations || [],
          status: r.status,
        })
      )
      .catch((err) =>
        sendResponse({ success: false, organisations: [], error: err.message })
      );
    return true;
  }

  if (request.action === "FETCH_ORG_MEMBERS") {
    (async () => {
      try {
        const { organisationId } = await getSettings();
        const targetOrgId = request.organisationId || organisationId;
        if (!targetOrgId) {
          sendResponse({ success: false, members: [] });
          return;
        }
        const r = await apiJson(
          `/api/organisations/members?organisationId=${encodeURIComponent(targetOrgId)}&assignable=true`,
          { method: "GET", cache: "no-store" }
        );
        const members = Array.isArray(r.data?.members)
          ? r.data.members.filter((m) => m.status === "Active")
          : [];
        sendResponse({ success: r.ok, members, status: r.status });
      } catch (err) {
        sendResponse({ success: false, members: [], error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "CHECK_CONNECTION") {
    apiJson(`/api/leads/check?t=${Date.now()}`, { method: "GET", cache: "no-store" })
      .then((r) =>
        sendResponse({
          success: r.ok,
          status: r.status,
          crmUrl: r.crmUrl,
          error: r.ok ? undefined : `Server responded with HTTP ${r.status}`,
        })
      )
      .catch((err) =>
        sendResponse({
          success: false,
          error: err.message || "Failed to reach Leadio CRM.",
        })
      );
    return true;
  }

  if (request.action === "FETCH_ALL_EXISTING_LEADS") {
    (async () => {
      try {
        const { crmUrl, organisationId } = await getSettings();
        const orgParam = organisationId
          ? `&organisationId=${encodeURIComponent(organisationId)}`
          : "";
        const res = await fetch(`${crmUrl}/api/leads/check?t=${Date.now()}${orgParam}`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });

        if (res.ok) {
          const data = await res.json();
          sendResponse({ success: true, leads: data.leads || [] });
        } else {
          sendResponse({ success: false, leads: [], error: `HTTP ${res.status}` });
        }
      } catch (err) {
        sendResponse({ success: false, leads: [], error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "CHECK_LEAD_EXISTS") {
    (async () => {
      try {
        const { crmUrl, organisationId } = await getSettings();
        const cleanPhone = (request.phone || "").replace(/\D/g, "").slice(-10);
        if (!cleanPhone) {
          sendResponse({ exists: false });
          return;
        }
        const orgParam = organisationId
          ? `&organisationId=${encodeURIComponent(organisationId)}`
          : "";

        const res = await fetch(
          `${crmUrl}/api/leads/check?phone=${encodeURIComponent(cleanPhone)}${orgParam}`,
          {
            method: "GET",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
          }
        );

        if (res.ok) {
          const data = await res.json();
          sendResponse({ success: true, exists: data.exists, lead: data.lead, crmUrl });
        } else {
          sendResponse({ success: false, exists: false, error: `HTTP ${res.status}` });
        }
      } catch (err) {
        sendResponse({ success: false, exists: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "BULK_CREATE_LEADS") {
    (async () => {
      try {
        const { crmUrl, organisationId } = await getSettings();
        const postUrl = `${crmUrl}/api/leads/batch`;
        const leadsWithOrg = (request.leads || []).map((l) => ({
          ...l,
          ...(organisationId && !l.organisationId ? { organisationId } : {}),
        }));

        const res = await fetch(postUrl, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organisationId: organisationId || undefined,
            assignedTo: request.assignedTo || undefined,
            leads: leadsWithOrg,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          sendResponse({
            success: true,
            count: data.count,
            created: data.created,
            skipped: data.skipped,
          });
        } else {
          const data = await res.json().catch(() => ({}));
          sendResponse({ success: false, error: data.error || `HTTP ${res.status}` });
        }
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "CREATE_LEAD") {
    (async () => {
      try {
        const { crmUrl, organisationId } = await getSettings();
        const postUrl = `${crmUrl}/api/leads`;
        const payload = {
          ...(request.leadData || {}),
          ...(organisationId && !request.leadData?.organisationId
            ? { organisationId }
            : {}),
        };

        const res = await fetch(postUrl, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          sendResponse({ success: true, lead: data, crmUrl });
        } else {
          sendResponse({
            success: false,
            error: data.error || `HTTP ${res.status}: Failed to create lead`,
          });
        }
      } catch (err) {
        sendResponse({
          success: false,
          error:
            err.message ||
            "Unable to connect to Leadio CRM API. Check your CRM URL in the Leadio sidebar.",
        });
      }
    })();
    return true;
  }
});
