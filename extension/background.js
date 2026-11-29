// Leadio CRM WhatsApp Capturer — Background Service Worker

const DEFAULT_CRM_URL = "http://localhost:3002";

// Initialize default settings
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(["crmUrl"], (res) => {
    if (!res.crmUrl) {
      chrome.storage.sync.set({ crmUrl: DEFAULT_CRM_URL });
    }
  });
});

async function getCrmUrl() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["crmUrl"], (res) => {
      resolve(res.crmUrl || DEFAULT_CRM_URL);
    });
  });
}

// Handle runtime messages from content script & popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "GET_CRM_URL") {
    getCrmUrl().then((url) => sendResponse({ crmUrl: url }));
    return true;
  }

  if (request.action === "SAVE_SETTINGS") {
    const rawUrl = (request.crmUrl || DEFAULT_CRM_URL).trim().replace(/\/+$/, "");
    chrome.storage.sync.set({ crmUrl: rawUrl }, () => {
      sendResponse({ success: true, crmUrl: rawUrl });
    });
    return true;
  }

  if (request.action === "CHECK_CONNECTION") {
    (async () => {
      try {
        const crmUrl = await getCrmUrl();
        const res = await fetch(`${crmUrl}/api/leads?pageSize=1`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (res.ok) {
          sendResponse({ success: true, status: res.status, crmUrl });
        } else {
          sendResponse({
            success: false,
            error: `Server responded with HTTP ${res.status}`,
            crmUrl,
          });
        }
      } catch (err) {
        sendResponse({
          success: false,
          error: err.message || "Failed to reach Leadio CRM. Is your dev server running?",
        });
      }
    })();
    return true;
  }

  if (request.action === "FETCH_ALL_EXISTING_LEADS") {
    (async () => {
      try {
        const crmUrl = await getCrmUrl();
        const res = await fetch(`${crmUrl}/api/leads/check?t=${Date.now()}`, {
          method: "GET",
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
        const crmUrl = await getCrmUrl();
        const cleanPhone = (request.phone || "").replace(/\D/g, "").slice(-10);
        if (!cleanPhone) {
          sendResponse({ exists: false });
          return;
        }

        const res = await fetch(`${crmUrl}/api/leads/check?phone=${encodeURIComponent(cleanPhone)}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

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
        const crmUrl = await getCrmUrl();
        const postUrl = `${crmUrl}/api/leads/batch`;

        const res = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leads: request.leads }),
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
        let crmUrl = await getCrmUrl();
        let postUrl = `${crmUrl}/api/leads`;

        let res = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request.leadData),
        });

        // If port 3002 was unreachable, try 3000 as automatic fallback
        if (!res.ok && crmUrl.includes("3002")) {
          try {
            const fallbackUrl = "http://localhost:3000/api/leads";
            const fallbackRes = await fetch(fallbackUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(request.leadData),
            });
            if (fallbackRes.ok) {
              const data = await fallbackRes.json();
              chrome.storage.sync.set({ crmUrl: "http://localhost:3000" });
              sendResponse({ success: true, lead: data, crmUrl: "http://localhost:3000" });
              return;
            }
          } catch {
            // keep original response
          }
        }

        const data = await res.json();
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
            "Unable to connect to Leadio CRM API. Please check your CRM URL in the extension popup.",
        });
      }
    })();
    return true;
  }
});

