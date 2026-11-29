// Leadio CRM WhatsApp Capturer — Popup Script

document.addEventListener("DOMContentLoaded", () => {
  const crmUrlInput = document.getElementById("crm-url");
  const connBadge = document.getElementById("conn-badge");
  const connText = document.getElementById("conn-text");
  const btnSave = document.getElementById("btn-save-settings");
  const btnOpenCrm = document.getElementById("btn-open-crm");
  const portChips = document.querySelectorAll(".port-chip");

  // Load current CRM URL
  chrome.runtime.sendMessage({ action: "GET_CRM_URL" }, (res) => {
    const url = res?.crmUrl || "http://localhost:3002";
    crmUrlInput.value = url;
    checkConnection();
  });

  // Quick port chip clicks
  portChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      crmUrlInput.value = chip.getAttribute("data-url");
    });
  });

  // Save settings & test
  btnSave.addEventListener("click", () => {
    const url = crmUrlInput.value.trim();
    btnSave.textContent = "Saving & Testing...";
    btnSave.disabled = true;

    chrome.runtime.sendMessage({ action: "SAVE_SETTINGS", crmUrl: url }, () => {
      checkConnection(() => {
        btnSave.textContent = "Saved & Tested ✓";
        btnSave.disabled = false;
        setTimeout(() => {
          btnSave.textContent = "Save & Test Connection";
        }, 2000);
      });
    });
  });

  // Open CRM dashboard button
  btnOpenCrm.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "GET_CRM_URL" }, (res) => {
      const url = res?.crmUrl || "http://localhost:3002";
      chrome.tabs.create({ url });
    });
  });

  function checkConnection(cb) {
    connBadge.className = "status-badge offline";
    connText.textContent = "Checking...";

    chrome.runtime.sendMessage({ action: "CHECK_CONNECTION" }, (res) => {
      if (res && res.success) {
        connBadge.className = "status-badge online";
        connText.textContent = "Connected";
      } else {
        connBadge.className = "status-badge offline";
        connText.textContent = "Offline";
      }
      if (cb) cb();
    });
  }
});

