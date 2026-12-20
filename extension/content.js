// Leadio CRM WhatsApp Capturer — High-Performance & Lag-Free Content Script
(function () {
  console.log("⚡ Leadio CRM WhatsApp Capturer (High-Performance Engine) loaded.");

  // Cache of existing leads: Map<cleanPhone, lead>
  const existingLeadsMap = new Map();
  // Selected chats for bulk import: Map<cleanPhone, { name, phone, cleanPhone }>
  const selectedChats = new Map();

  let crmBaseUrl = "https://leadio.magicscale.in";
  let isBulkSubmitting = false;
  let isSyncing = false;
  let isApplyingStorageUpdate = false;
  let scheduledSyncId = null;
  let lastActiveChatTitle = "";

  function syncSelectedChatsToStorage() {
    if (isApplyingStorageUpdate || !chrome?.storage?.local) return;
    chrome.storage.local.set({
      selectedWhatsAppChats: Array.from(selectedChats.values()),
    });
  }

  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes.selectedWhatsAppChats) {
        const nextList = Array.isArray(changes.selectedWhatsAppChats.newValue)
          ? changes.selectedWhatsAppChats.newValue
          : [];
        isApplyingStorageUpdate = true;
        selectedChats.clear();
        nextList.forEach((item) => {
          if (item?.cleanPhone) {
            selectedChats.set(item.cleanPhone, item);
          }
        });
        scheduleSync();
        renderBulkBar();
        isApplyingStorageUpdate = false;
      }
      if (areaName === "sync" && changes.organisationId) {
        refreshExistingLeads();
      }
    });
  }

  const STATUS_META = {
    new: {
      label: "New",
      icon: "✦",
    },
    not_connected: {
      label: "Not Connected",
      icon: "📵",
    },
    in_discussion: {
      label: "In Discussion",
      icon: "💬",
    },
    converted: {
      label: "Converted",
      icon: "✓",
    },
    not_interested: {
      label: "Not Interested",
      icon: "✕",
    },
  };

  function getStatusMeta(status) {
    return STATUS_META[status] || STATUS_META.new;
  }

  // 1. Fetch existing leads from Leadio CRM
  function refreshExistingLeads() {
    chrome.runtime.sendMessage({ action: "GET_CRM_URL" }, (urlRes) => {
      if (urlRes?.crmUrl) {
        crmBaseUrl = urlRes.crmUrl;
      }

      chrome.runtime.sendMessage({ action: "FETCH_ALL_EXISTING_LEADS" }, (res) => {
        if (res && res.success && Array.isArray(res.leads)) {
          existingLeadsMap.clear();
          res.leads.forEach((l) => {
            if (l.cleanPhone && l.cleanPhone.length >= 10) {
              existingLeadsMap.set(l.cleanPhone, l);
            }
          });
          scheduleSync();
          updateHeaderButtonState();
        }
      });
    });
  }

  refreshExistingLeads();
  // Real-time polling every 3 seconds for instant CRM sync
  setInterval(refreshExistingLeads, 3000);

  // Instantly re-fetch when returning to the WhatsApp Web tab from CRM
  window.addEventListener("focus", refreshExistingLeads);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      refreshExistingLeads();
    }
  });

  // 2. Throttled DOM Sync using requestAnimationFrame (Guarantees 60fps & Zero Freezing)
  function scheduleSync() {
    if (scheduledSyncId) return;
    scheduledSyncId = requestAnimationFrame(() => {
      scheduledSyncId = null;
      syncChatListBadgesAndCheckboxes();
    });
  }

  function getChatHeader() {
    return (
      document.querySelector("#main header") ||
      document.querySelector('div[data-testid="conversation-header"]') ||
      document.querySelector("header._amid") ||
      document.querySelector("#main > div > header")
    );
  }

  function extractChatInfo() {
    let title = "";
    let phone = "";
    let notes = "";

    const header = getChatHeader();
    if (header) {
      const titleEl =
        header.querySelector("span[dir='auto']") ||
        header.querySelector("div[role='button'] span") ||
        header.querySelector("span[title]");
      if (titleEl) {
        title = (titleEl.getAttribute("title") || titleEl.innerText || "").trim();
      }

      const phoneMatch =
        title.match(/(?:\+91[\-\s]?)?[6-9]\d{9}\b/) ||
        title.match(/\+?\d[\d\s\-\(\)]{8,15}\d/);
      if (phoneMatch) {
        phone = phoneMatch[0].replace(/[\s\-\(\)]/g, "");
      }

      const allSpans = header.querySelectorAll("span[dir='auto'], span[title]");
      for (const el of allSpans) {
        const txt = (el.innerText || "").trim();
        if (
          txt &&
          txt !== title &&
          !txt.includes("online") &&
          !txt.includes("typing") &&
          !txt.includes("click here")
        ) {
          const subMatch =
            txt.match(/(?:\+91[\-\s]?)?[6-9]\d{9}\b/) ||
            txt.match(/\+?\d[\d\s\-\(\)]{8,15}\d/);
          if (subMatch && !phone) {
            phone = subMatch[0].replace(/[\s\-\(\)]/g, "");
          }
        }
      }
    }

    const msgEls = document.querySelectorAll(
      "#main .message-in, #main div[data-testid='msg-container'], #main div.copyable-text"
    );
    const recentMsgs = [];
    msgEls.forEach((el) => {
      const text = (el.innerText || "").trim();
      if (text && text.length > 2 && text.length < 500 && !text.includes("\n\n\n")) {
        recentMsgs.push(text);
      }
    });

    const lastMsgs = recentMsgs.slice(-4);
    if (lastMsgs.length > 0) {
      notes = lastMsgs.join("\n---\n");
      if (!phone) {
        for (const msg of recentMsgs.slice(-10)) {
          const match = msg.match(/(?:\+91[\-\s]?)?[6-9]\d{9}\b/);
          if (match) {
            phone = match[0].replace(/[\s\-\(\)]/g, "");
            break;
          }
        }
      }
    }

    if (phone.length === 10) {
      phone = "+91" + phone;
    } else if (phone.length === 12 && phone.startsWith("91")) {
      phone = "+" + phone;
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);

    return { title, phone, cleanPhone, notes };
  }

  function showToast(message, type = "success") {
    const existing = document.getElementById("leadio-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.id = "leadio-toast";
    toast.className = type;
    toast.innerHTML = `
      <span>${type === "success" ? "🎉" : "⚠️"}</span>
      <span>${message}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(20px)";
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  }

  // 3. Ultra-Fast & Non-Blocking Chat List Synchronization
  function getChatRows() {
    const cellContainers = document.querySelectorAll(
      "#pane-side div[data-testid='cell-frame-container']"
    );
    if (cellContainers.length > 0) return Array.from(cellContainers);

    const listItems = document.querySelectorAll("#pane-side div[role='listitem']");
    if (listItems.length > 0) return Array.from(listItems);

    const rows = document.querySelectorAll("#pane-side div[role='row']");
    return Array.from(rows);
  }

  function syncChatListBadgesAndCheckboxes() {
    if (isSyncing) return;
    isSyncing = true;

    try {
      // Clean up any stray orphan wrappers attached to outer elements
      const stray = document.querySelectorAll("#pane-side div[role='row'] > .leadio-checkbox-wrapper");
      for (let i = 0; i < stray.length; i++) stray[i].remove();

      const chatRows = getChatRows();

      for (let i = 0; i < chatRows.length; i++) {
        const row = chatRows[i];

        const titleEl =
          row.querySelector("span[dir='auto'][title]") ||
          row.querySelector("span[title]") ||
          row.querySelector("span[dir='auto']");

        if (!titleEl) continue;

        const titleText = (titleEl.getAttribute("title") || titleEl.innerText || "").trim();
        const phoneDigits = titleText.replace(/\D/g, "").slice(-10);

        // Match existing lead in Leadio CRM
        let match = null;
        if (phoneDigits.length >= 10 && existingLeadsMap.has(phoneDigits)) {
          match = existingLeadsMap.get(phoneDigits);
        } else {
          for (const [, lead] of existingLeadsMap) {
            if (
              lead.name &&
              lead.name.toLowerCase() === titleText.toLowerCase() &&
              titleText.length > 2
            ) {
              match = lead;
              break;
            }
          }
        }

        // Get or create fixed-width column wrapper
        let wrap = row.querySelector(":scope > .leadio-checkbox-wrapper");
        if (!wrap) {
          wrap = document.createElement("div");
          wrap.className = "leadio-checkbox-wrapper";
          row.insertBefore(wrap, row.firstElementChild);
        }

        if (match) {
          // Case A: Already in CRM
          const currentStatus = match.status || "new";
          const renderedStatus = row.dataset.leadioStatus;

          if (row.dataset.leadioState !== "saved" || renderedStatus !== currentStatus) {
            row.dataset.leadioState = "saved";
            row.dataset.leadioStatus = currentStatus;

            const meta = getStatusMeta(currentStatus);

            wrap.innerHTML = `<span class="leadio-saved-icon status-${currentStatus}" title="Already in Leadio CRM: ${meta.label}">✓</span>`;

            // Badge next to title
            let badge = row.querySelector(".leadio-chat-list-badge");
            if (!badge) {
              badge = document.createElement("span");
              titleEl.parentElement.appendChild(badge);
            }
            badge.className = `leadio-chat-list-badge status-${currentStatus}`;
            badge.innerHTML = `<span class="leadio-badge-icon">${meta.icon}</span> <span>${meta.label}</span>`;
            badge.title = `Leadio CRM Status: ${meta.label}`;
          }
        } else {
          // Case B: Unsaved chat — interactive checkbox
          if (row.dataset.leadioState === "saved") {
            const existingBadge = row.querySelector(".leadio-chat-list-badge");
            if (existingBadge) existingBadge.remove();
            delete row.dataset.leadioStatus;
          }

          const cleanPhoneKey = phoneDigits || titleText;
          const isSelected = selectedChats.has(cleanPhoneKey);

          let rawPhone = titleText;
          if (phoneDigits.length === 10) rawPhone = "+91" + phoneDigits;

          // Store metadata on row for instant event delegation
          row.dataset.leadioState = "unsaved";
          row.dataset.leadioPhone = rawPhone;
          row.dataset.leadioName = titleText;
          row.dataset.leadioClean = cleanPhoneKey;

          // Remove already-saved badge if previously present
          const existingBadge = row.querySelector(".leadio-chat-list-badge");
          if (existingBadge) existingBadge.remove();

          let cb = wrap.querySelector(".leadio-bulk-checkbox");
          if (!cb) {
            wrap.innerHTML = "";
            cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "leadio-bulk-checkbox";
            cb.title = `Select ${titleText} to import into Leadio CRM`;
            cb.dataset.cleanPhone = cleanPhoneKey;
            wrap.appendChild(cb);
          }

          if (cb.checked !== isSelected) {
            cb.checked = isSelected;
          }
        }
      }
    } finally {
      isSyncing = false;
    }
  }

  // 4. Capture-Phase Event Delegation (Stops WhatsApp from opening chat when checkbox is clicked)
  document.addEventListener(
    "click",
    (e) => {
      const checkboxWrap = e.target.closest(".leadio-checkbox-wrapper");
      if (!checkboxWrap) return;

      e.stopPropagation(); // DO NOT trigger WhatsApp chat open!

      const cb = checkboxWrap.querySelector(".leadio-bulk-checkbox");
      if (!cb) return;

      if (e.target !== cb) {
        cb.checked = !cb.checked;
      }

      const row = checkboxWrap.closest("[data-leadio-clean]");
      if (row) {
        const cleanPhone = row.dataset.leadioClean;
        const phone = row.dataset.leadioPhone;
        const name = row.dataset.leadioName;

        if (cb.checked) {
          selectedChats.set(cleanPhone, {
            name: name || phone,
            restaurantName: name || phone,
            phone: phone,
            cleanPhone: cleanPhone,
          });
        } else {
          selectedChats.delete(cleanPhone);
        }
        renderBulkBar();
      }
    },
    true // Capture phase is critical to intercept before WhatsApp
  );

  // 5. Floating Bulk Action Bar (Glassmorphic & Sleek)
  function renderBulkBar() {
    syncSelectedChatsToStorage();
    let bar = document.getElementById("leadio-bulk-bar");

    if (selectedChats.size === 0) {
      if (bar) bar.remove();
      return;
    }

    if (!bar) {
      bar = document.createElement("div");
      bar.id = "leadio-bulk-bar";
      document.body.appendChild(bar);
    }

    const count = selectedChats.size;

    bar.innerHTML = `
      <div class="leadio-bulk-header">
        <div class="leadio-bulk-badge">
          <span>⚡ Leadio CRM</span>
          <span class="leadio-bulk-count-pill">${count} Selected</span>
        </div>
        <div class="leadio-bulk-links">
          <button type="button" class="leadio-bulk-link-btn" id="leadio-select-all-visible">Select All</button>
          <button type="button" class="leadio-bulk-link-btn" id="leadio-clear-all" style="color: #cbd5e1;">Clear</button>
        </div>
      </div>
      <button type="button" class="leadio-bulk-submit-btn" id="leadio-submit-bulk-btn" ${isBulkSubmitting ? "disabled" : ""}>
        <span>${isBulkSubmitting ? "Importing Leads..." : `⚡ Submit ${count} Leads to CRM as "New"`}</span>
      </button>
    `;

    bar.querySelector("#leadio-clear-all").onclick = (e) => {
      e.stopPropagation();
      selectedChats.clear();
      scheduleSync();
      renderBulkBar();
    };

    bar.querySelector("#leadio-select-all-visible").onclick = (e) => {
      e.stopPropagation();
      selectAllVisibleUnsavedChats();
    };

    bar.querySelector("#leadio-submit-bulk-btn").onclick = (e) => {
      e.stopPropagation();
      submitBulkLeads();
    };
  }

  function selectAllVisibleUnsavedChats() {
    const unsavedRows = document.querySelectorAll("#pane-side [data-leadio-clean]");
    unsavedRows.forEach((row) => {
      const cleanPhone = row.dataset.leadioClean;
      const phone = row.dataset.leadioPhone;
      const name = row.dataset.leadioName;

      selectedChats.set(cleanPhone, {
        name: name || phone,
        restaurantName: name || phone,
        phone: phone,
        cleanPhone: cleanPhone,
      });

      const cb = row.querySelector(".leadio-bulk-checkbox");
      if (cb) cb.checked = true;
    });
    renderBulkBar();
  }

  // 6. Submit Bulk Leads to Leadio CRM
  function submitBulkLeads() {
    if (selectedChats.size === 0 || isBulkSubmitting) return;

    isBulkSubmitting = true;
    renderBulkBar();

    const leadsPayload = Array.from(selectedChats.values()).map((chat) => ({
      restaurantName: chat.restaurantName || chat.name || chat.phone,
      name: chat.name || chat.restaurantName || chat.phone,
      phone: chat.phone,
      city: "Unspecified",
      services: [],
      status: "new",
      source: "whatsapp",
      notes: "Imported via WhatsApp Bulk Tool",
    }));

    chrome.runtime.sendMessage(
      { action: "BULK_CREATE_LEADS", leads: leadsPayload },
      (response) => {
        isBulkSubmitting = false;

        if (response && response.success) {
          const importedCount = response.count || leadsPayload.length;
          showToast(`🎉 Successfully imported ${importedCount} leads into Leadio CRM with tag "New"!`);

          leadsPayload.forEach((item) => {
            const clean = (item.phone || "").replace(/\D/g, "").slice(-10);
            if (clean) existingLeadsMap.set(clean, item);
          });

          selectedChats.clear();
          renderBulkBar();
          scheduleSync();
          updateHeaderButtonState();
        } else {
          renderBulkBar();
          showToast(response?.error || "Failed to import leads. Check CRM server.", "error");
        }
      }
    );
  }

  // 7. Active Chat Header Button (1-Click Save or Open in CRM)
  function updateHeaderButtonState() {
    const header = getChatHeader();
    if (!header) return;

    const info = extractChatInfo();
    const existing = info.cleanPhone ? existingLeadsMap.get(info.cleanPhone) : null;

    // Only update if state or chat changed to prevent unnecessary re-rendering
    const currentKey = `${info.title}_${info.cleanPhone}_${existing ? existing.status : 'new'}`;
    if (lastActiveChatTitle === currentKey && document.getElementById("leadio-header-btn")) {
      return;
    }
    lastActiveChatTitle = currentKey;

    let btn = document.getElementById("leadio-header-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "leadio-header-btn";
      btn.type = "button";

      const toolbar = header.querySelector("div[role='toolbar']") || header.lastElementChild;
      if (toolbar) {
        toolbar.parentElement.insertBefore(btn, toolbar);
      } else {
        header.appendChild(btn);
      }
    }

    if (existing) {
      const meta = getStatusMeta(existing.status);

      btn.className = `leadio-already-saved status-${existing.status || "new"}`;
      btn.title = `Lead is in Leadio CRM (${meta.label}). Click to open in CRM.`;
      btn.innerHTML = `
        <span style="font-size: 13px;">${meta.icon}</span>
        <span>In Leadio: ${meta.label}</span>
        <span style="font-size: 11px; opacity: 0.85; margin-left: 2px;">↗</span>
      `;
      btn.onclick = (e) => {
        e.stopPropagation();
        window.open(`${crmBaseUrl}/?search=${encodeURIComponent(info.cleanPhone)}`, "_blank");
      };
    } else {
      btn.className = "leadio-btn-add";
      btn.title = "1-Click Seed to Leadio CRM as New Lead";
      btn.innerHTML = `
        <svg viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
        <span>+ Add to Leadio</span>
      `;
      btn.onclick = (e) => {
        e.stopPropagation();
        quickSaveSingleLead(info);
      };
    }
  }

  function quickSaveSingleLead(info) {
    const clean = info.cleanPhone;
    if (!clean) {
      const entered = prompt("Phone number not detected. Please enter phone number:");
      if (entered && entered.trim()) {
        info.phone = entered.trim();
        info.cleanPhone = entered.trim().replace(/\D/g, "").slice(-10);
      } else {
        return;
      }
    }

    const leadPayload = {
      restaurantName: info.title || info.phone,
      name: info.title || info.phone,
      phone: info.phone,
      city: "Unspecified",
      services: [],
      status: "new",
      source: "whatsapp",
      notes: info.notes || "Captured via WhatsApp 1-Click Extension",
    };

    chrome.runtime.sendMessage(
      { action: "CREATE_LEAD", leadData: leadPayload },
      (response) => {
        if (response && response.success) {
          existingLeadsMap.set(info.cleanPhone, response.lead || leadPayload);
          showToast(`✓ Added ${leadPayload.restaurantName} to Leadio CRM as New Lead!`);
          lastActiveChatTitle = "";
          updateHeaderButtonState();
          scheduleSync();
        } else {
          showToast(response?.error || "Failed to save lead.", "error");
        }
      }
    );
  }

  // 8. High-Performance Scroll & Mutation Listeners (No Infinite Loops)
  // Listen to scroll events on pane-side directly
  function attachScrollListener() {
    const pane = document.getElementById("pane-side");
    if (pane && !pane.dataset.leadioScrollAttached) {
      pane.dataset.leadioScrollAttached = "true";
      pane.addEventListener("scroll", scheduleSync, { passive: true });
    }
  }

  // Safe, scoped MutationObserver restricted to #pane-side and header changes
  let observerDebounce = null;
  const safeObserver = new MutationObserver((mutations) => {
    if (isSyncing) return; // Prevent mutation recursion!

    // Check if mutation is relevant (inside #pane-side or #main header)
    let isRelevant = false;
    for (let i = 0; i < mutations.length; i++) {
      const target = mutations[i].target;
      if (
        target &&
        (target.id === "pane-side" ||
          target.closest?.("#pane-side") ||
          target.closest?.("#main header"))
      ) {
        isRelevant = true;
        break;
      }
    }

    if (!isRelevant) return;

    if (observerDebounce) clearTimeout(observerDebounce);
    observerDebounce = setTimeout(() => {
      attachScrollListener();
      scheduleSync();
      updateHeaderButtonState();
    }, 150);
  });

  safeObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Light periodic fallback every 2 seconds
  setInterval(() => {
    attachScrollListener();
    scheduleSync();
    updateHeaderButtonState();
  }, 2000);
})();
