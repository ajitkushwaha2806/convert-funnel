// Leadio CRM Sidebar Script — Auth, Organisation Switcher & Connection

document.addEventListener("DOMContentLoaded", () => {
  const crmUrlInput = document.getElementById("crm-url");
  const settingsCard = document.getElementById("settings-card");
  const btnToggleSettings = document.getElementById("btn-toggle-settings");
  const btnSaveSettings = document.getElementById("btn-save-settings");
  const portChips = document.querySelectorAll(".port-chip");

  const connBadge = document.getElementById("conn-badge");
  const connText = document.getElementById("conn-text");

  const authCard = document.getElementById("auth-card");
  const authError = document.getElementById("auth-error");
  const stepEmail = document.getElementById("auth-step-email");
  const stepCreds = document.getElementById("auth-step-creds");
  const emailInput = document.getElementById("login-email");
  const emailLabel = document.getElementById("auth-email-label");
  const btnContinueEmail = document.getElementById("btn-continue-email");
  const btnChangeEmail = document.getElementById("btn-change-email");

  const tabPassword = document.getElementById("tab-password");
  const tabOtp = document.getElementById("tab-otp");
  const panelPassword = document.getElementById("panel-password");
  const panelOtp = document.getElementById("panel-otp");
  const passwordInput = document.getElementById("login-password");
  const btnTogglePw = document.getElementById("btn-toggle-pw");
  const btnLoginPassword = document.getElementById("btn-login-password");
  const btnSendOtp = document.getElementById("btn-send-otp");
  const otpVerifyWrap = document.getElementById("otp-verify-wrap");
  const otpBoxes = Array.from(document.querySelectorAll("#otp-boxes .otp-box"));
  const btnVerifyOtp = document.getElementById("btn-verify-otp");

  const workspaceView = document.getElementById("workspace-view");
  const orgSwitcher = document.getElementById("org-switcher");
  const orgTrigger = document.getElementById("org-trigger");
  const orgTriggerAvatar = document.getElementById("org-trigger-avatar");
  const orgTriggerName = document.getElementById("org-trigger-name");
  const orgTriggerDot = document.getElementById("org-trigger-dot");
  const orgMenu = document.getElementById("org-menu");
  const btnOpenCrm = document.getElementById("btn-open-crm");

  const selectedCountPill = document.getElementById("selected-count-pill");
  const btnClearSelected = document.getElementById("btn-clear-selected");
  const selectedEmpty = document.getElementById("selected-empty");
  const selectedControls = document.getElementById("selected-controls");
  const selectedListEl = document.getElementById("selected-list");
  const importFeedback = document.getElementById("import-feedback");
  const importError = document.getElementById("import-error");
  const assignSwitcher = document.getElementById("assign-switcher");
  const assignTrigger = document.getElementById("assign-trigger");
  const assignTriggerAvatar = document.getElementById("assign-trigger-avatar");
  const assignTriggerName = document.getElementById("assign-trigger-name");
  const assignMenu = document.getElementById("assign-menu");
  const btnImportSelected = document.getElementById("btn-import-selected");

  const footerUser = document.getElementById("footer-user");
  const userAvatar = document.getElementById("user-avatar");
  const userName = document.getElementById("user-name");
  const userEmail = document.getElementById("user-email");
  const btnLogout = document.getElementById("btn-logout");

  let savedOrgId = "";
  let currentEmail = "";
  let currentUser = null;
  let activeOrgRole = "Member";
  let orgMembers = [];
  let selectedLeads = [];
  let selectedAssignee = null; // null = Unassigned, or { id, name, email, initials, avatar }

  function showError(msg) {
    if (!msg) {
      authError.classList.add("hidden");
      authError.textContent = "";
    } else {
      authError.textContent = msg;
      authError.classList.remove("hidden");
    }
  }

  function setAuthMode(mode) {
    if (mode === "password") {
      tabPassword.classList.add("active");
      tabOtp.classList.remove("active");
      panelPassword.classList.remove("hidden");
      panelOtp.classList.add("hidden");
    } else {
      tabOtp.classList.add("active");
      tabPassword.classList.remove("active");
      panelOtp.classList.remove("hidden");
      panelPassword.classList.add("hidden");
    }
  }

  function renderSignedIn(user) {
    currentUser = user;
    authCard.classList.add("hidden");
    workspaceView.classList.remove("hidden");
    footerUser.classList.remove("hidden");

    userName.textContent = user.name || "User";
    userEmail.textContent = user.email || "";
    const initials = (user.name || user.email || "U")
      .split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    if (user.avatar) {
      userAvatar.innerHTML = `<img src="${user.avatar}" alt="${user.name || "User"}" />`;
    } else {
      userAvatar.textContent = initials;
    }

    loadOrganisations();
  }

  function renderSignedOut() {
    workspaceView.classList.add("hidden");
    footerUser.classList.add("hidden");
    authCard.classList.remove("hidden");
    stepEmail.classList.remove("hidden");
    stepCreds.classList.add("hidden");
    showError("");
  }

  function initSession() {
    checkConnection(() => {
      chrome.runtime.sendMessage({ action: "AUTH_ME" }, (res) => {
        if (res && res.success && res.user) {
          renderSignedIn(res.user);
        } else {
          renderSignedOut();
        }
      });
    });
  }

  // Load saved settings
  chrome.runtime.sendMessage({ action: "GET_SETTINGS" }, (res) => {
    crmUrlInput.value = res?.crmUrl || "https://leadio.magicscale.in";
    savedOrgId = res?.organisationId || "";
    initSession();
  });

  // Settings toggle
  btnToggleSettings.addEventListener("click", () => {
    settingsCard.classList.toggle("hidden");
  });

  portChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      crmUrlInput.value = chip.getAttribute("data-url") || "";
    });
  });

  btnSaveSettings.addEventListener("click", () => {
    const url = crmUrlInput.value.trim();
    btnSaveSettings.textContent = "Connecting...";
    btnSaveSettings.disabled = true;

    chrome.runtime.sendMessage({ action: "SAVE_SETTINGS", crmUrl: url }, () => {
      initSession();
      btnSaveSettings.textContent = "Save & Reconnect";
      btnSaveSettings.disabled = false;
      settingsCard.classList.add("hidden");
    });
  });

  // Auth Step 1: Check Email
  function handleContinueEmail() {
    const email = emailInput.value.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      showError("Please enter a valid email address.");
      return;
    }
    showError("");
    btnContinueEmail.textContent = "Checking...";
    btnContinueEmail.disabled = true;

    chrome.runtime.sendMessage({ action: "AUTH_CHECK_EMAIL", email }, (res) => {
      btnContinueEmail.innerHTML =
        '<span>Continue</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
      btnContinueEmail.disabled = false;

      if (!res || !res.success) {
        showError(res?.message || "Could not reach Leadio server.");
        return;
      }

      const exists = Boolean(res?.data?.exists ?? res?.exists);
      if (!exists) {
        showError("No Leadio account found with this email. Sign up on Leadio first.");
        return;
      }

      const hasPassword = Boolean(res?.data?.hasPassword ?? res?.hasPassword);
      currentEmail = email;
      emailLabel.textContent = email;
      stepEmail.classList.add("hidden");
      stepCreds.classList.remove("hidden");
      setAuthMode(hasPassword ? "password" : "otp");
      if (hasPassword) passwordInput.focus();
    });
  }

  btnContinueEmail.addEventListener("click", handleContinueEmail);
  emailInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleContinueEmail();
  });

  btnChangeEmail.addEventListener("click", () => {
    stepCreds.classList.add("hidden");
    stepEmail.classList.remove("hidden");
    otpVerifyWrap.classList.add("hidden");
    passwordInput.value = "";
    otpBoxes.forEach((b) => (b.value = ""));
    showError("");
  });

  if (btnTogglePw) {
    btnTogglePw.addEventListener("click", () => {
      passwordInput.type = passwordInput.type === "password" ? "text" : "password";
    });
  }

  tabPassword.addEventListener("click", () => setAuthMode("password"));
  tabOtp.addEventListener("click", () => setAuthMode("otp"));

  // Auth Step 2A: Password Login
  function handlePasswordLogin() {
    const password = passwordInput.value;
    if (!password) {
      showError("Please enter your password.");
      return;
    }
    showError("");
    btnLoginPassword.textContent = "Signing in...";
    btnLoginPassword.disabled = true;

    chrome.runtime.sendMessage(
      { action: "AUTH_LOGIN", email: currentEmail, password },
      (res) => {
        btnLoginPassword.innerHTML =
          '<span>Sign In</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
        btnLoginPassword.disabled = false;

        if (res && res.success) {
          initSession();
        } else {
          showError(res?.message || "Invalid email or password.");
        }
      }
    );
  }

  btnLoginPassword.addEventListener("click", handlePasswordLogin);
  passwordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handlePasswordLogin();
  });

  // Auth Step 2B: Send OTP
  btnSendOtp.addEventListener("click", () => {
    showError("");
    btnSendOtp.textContent = "Sending OTP...";
    btnSendOtp.disabled = true;

    chrome.runtime.sendMessage({ action: "AUTH_OTP_SEND", email: currentEmail }, (res) => {
      btnSendOtp.textContent = "Resend OTP";
      btnSendOtp.disabled = false;

      if (res && res.success) {
        otpVerifyWrap.classList.remove("hidden");
        if (otpBoxes[0]) otpBoxes[0].focus();
      } else {
        showError(res?.message || "Failed to send OTP.");
      }
    });
  });

  // 6-box OTP keyboard & paste UX
  otpBoxes.forEach((box, idx) => {
    box.addEventListener("input", () => {
      const val = box.value.replace(/\D/g, "");
      box.value = val.slice(0, 1);
      if (val && idx < otpBoxes.length - 1) {
        otpBoxes[idx + 1].focus();
      }
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && idx > 0) {
        otpBoxes[idx - 1].focus();
      } else if (e.key === "Enter") {
        handleVerifyOtp();
      }
    });
    box.addEventListener("paste", (e) => {
      const pasted = (e.clipboardData?.getData("text") || "")
        .replace(/\D/g, "")
        .slice(0, 6);
      if (!pasted) return;
      e.preventDefault();
      pasted.split("").forEach((ch, i) => {
        if (otpBoxes[i]) otpBoxes[i].value = ch;
      });
      const focusIdx = Math.min(5, pasted.length - 1);
      if (otpBoxes[focusIdx]) otpBoxes[focusIdx].focus();
    });
  });

  // Auth Step 2C: Verify OTP
  function handleVerifyOtp() {
    const code = otpBoxes.map((b) => b.value.trim()).join("");
    if (!code || code.length < 6) {
      showError("Please enter the 6-digit verification code.");
      return;
    }
    showError("");
    btnVerifyOtp.textContent = "Verifying...";
    btnVerifyOtp.disabled = true;

    chrome.runtime.sendMessage(
      { action: "AUTH_OTP_VERIFY", email: currentEmail, code },
      (res) => {
        btnVerifyOtp.textContent = "Verify & Sign In";
        btnVerifyOtp.disabled = false;

        if (res && res.success) {
          initSession();
        } else {
          showError(res?.message || "Invalid or expired OTP.");
        }
      }
    );
  }

  btnVerifyOtp.addEventListener("click", handleVerifyOtp);

  let orgList = [];

  function renderOrgAvatar(el, org) {
    const initials = (org?.name || "O")
      .split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
    if (org?.logo) {
      el.innerHTML = `<img src="${org.logo}" alt="${org.name || "Org"}" />`;
    } else {
      el.textContent = initials;
    }
  }

  function selectOrganisation(org) {
    if (!org) return;
    savedOrgId = org.id;
    activeOrgRole = org.role || "Member";
    renderOrgAvatar(orgTriggerAvatar, org);
    orgTriggerName.textContent = org.name;
    orgTriggerDot.style.display = "inline-block";

    chrome.runtime.sendMessage({
      action: "SAVE_SETTINGS",
      crmUrl: crmUrlInput.value.trim(),
      organisationId: org.id,
      organisationName: org.name,
    });

    renderOrgMenu();
    orgMenu.classList.add("hidden");
    orgTrigger.classList.remove("open");

    loadAssignableMembers(org.id);
  }

  function getAssigneeOptions() {
    const unassigned = {
      id: "",
      name: "Unassigned",
      email: "",
      initials: "--",
      avatar: "",
    };

    if (activeOrgRole === "Admin") {
      const mapped = orgMembers.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email || "",
        avatar: m.avatar || "",
        initials: (m.name || "M")
          .split(" ")
          .map((p) => p[0])
          .join("")
          .toUpperCase()
          .slice(0, 2),
      }));
      return [unassigned, ...mapped];
    }

    // Member can either leave Unassigned or assign to themselves
    if (currentUser) {
      const selfOption = {
        id: currentUser.id || "",
        name: currentUser.name || currentUser.email,
        email: currentUser.email || "",
        avatar: currentUser.avatar || "",
        initials: (currentUser.name || currentUser.email || "U")
          .split(" ")
          .map((p) => p[0])
          .join("")
          .toUpperCase()
          .slice(0, 2),
        isSelf: true,
      };
      return [unassigned, selfOption];
    }

    return [unassigned];
  }

  function updateAssignTriggerUI() {
    const opt = selectedAssignee || getAssigneeOptions()[0];
    if (!opt || !opt.id) {
      assignTriggerAvatar.textContent = "--";
      assignTriggerName.textContent = "Unassigned";
    } else {
      renderOrgAvatar(assignTriggerAvatar, { name: opt.name, logo: opt.avatar });
      assignTriggerName.textContent = opt.isSelf ? `${opt.name} (You)` : opt.name;
    }
  }

  function renderAssignMenu() {
    const options = getAssigneeOptions();
    const activeId = selectedAssignee?.id || "";
    assignMenu.innerHTML = "";

    options.forEach((opt) => {
      const isSelected = opt.id === activeId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `org-item${isSelected ? " active" : ""}`;

      const left = document.createElement("div");
      left.className = "org-item-left";

      const av = document.createElement("div");
      av.className = "org-avatar";
      if (!opt.id) {
        av.textContent = "--";
      } else {
        renderOrgAvatar(av, { name: opt.name, logo: opt.avatar });
      }

      const nm = document.createElement("span");
      nm.className = "org-item-name";
      nm.textContent = opt.isSelf ? `${opt.name} (You)` : opt.name;

      left.appendChild(av);
      left.appendChild(nm);
      btn.appendChild(left);

      if (isSelected) {
        const chk = document.createElement("span");
        chk.className = "org-check";
        chk.textContent = "✓";
        btn.appendChild(chk);
      }

      btn.addEventListener("click", () => {
        selectedAssignee = opt.id ? opt : null;
        updateAssignTriggerUI();
        renderAssignMenu();
        assignMenu.classList.add("hidden");
        assignTrigger.classList.remove("open");
      });

      assignMenu.appendChild(btn);
    });
  }

  function loadAssignableMembers(orgId) {
    selectedAssignee = null;
    if (activeOrgRole !== "Admin") {
      orgMembers = [];
      updateAssignTriggerUI();
      renderAssignMenu();
      return;
    }

    chrome.runtime.sendMessage(
      { action: "FETCH_ORG_MEMBERS", organisationId: orgId },
      (res) => {
        orgMembers = res && res.success && Array.isArray(res.members) ? res.members : [];
        updateAssignTriggerUI();
        renderAssignMenu();
      }
    );
  }

  assignTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = !assignMenu.classList.contains("hidden");
    assignMenu.classList.toggle("hidden", isOpen);
    assignTrigger.classList.toggle("open", !isOpen);
  });

  function renderOrgMenu() {
    orgMenu.innerHTML = "";
    orgList.forEach((org) => {
      const isSelected = org.id === savedOrgId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `org-item${isSelected ? " active" : ""}`;

      const left = document.createElement("div");
      left.className = "org-item-left";

      const av = document.createElement("div");
      av.className = "org-avatar";
      renderOrgAvatar(av, org);

      const nm = document.createElement("span");
      nm.className = "org-item-name";
      nm.textContent = org.name;

      left.appendChild(av);
      left.appendChild(nm);
      btn.appendChild(left);

      if (isSelected) {
        const chk = document.createElement("span");
        chk.className = "org-check";
        chk.textContent = "✓";
        btn.appendChild(chk);
      }

      btn.addEventListener("click", () => selectOrganisation(org));
      orgMenu.appendChild(btn);
    });
  }

  orgTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    if (orgList.length === 0) return;
    const isOpen = !orgMenu.classList.contains("hidden");
    orgMenu.classList.toggle("hidden", isOpen);
    orgTrigger.classList.toggle("open", !isOpen);
  });

  document.addEventListener("click", (e) => {
    if (!orgSwitcher.contains(e.target)) {
      orgMenu.classList.add("hidden");
      orgTrigger.classList.remove("open");
    }
    if (!assignSwitcher.contains(e.target)) {
      assignMenu.classList.add("hidden");
      assignTrigger.classList.remove("open");
    }
  });

  function renderSelectedLeads() {
    const count = selectedLeads.length;
    selectedCountPill.textContent = String(count);

    if (count === 0) {
      btnClearSelected.classList.add("hidden");
      selectedEmpty.classList.remove("hidden");
      selectedControls.classList.add("hidden");
      selectedListEl.innerHTML = "";
      return;
    }

    btnClearSelected.classList.remove("hidden");
    selectedEmpty.classList.add("hidden");
    selectedControls.classList.remove("hidden");
    btnImportSelected.textContent = `Import ${count} Lead${count > 1 ? "s" : ""} to Leadio`;

    selectedListEl.innerHTML = "";
    selectedLeads.forEach((chat) => {
      const row = document.createElement("div");
      row.className = "selected-item";

      const info = document.createElement("div");
      info.className = "selected-item-info";

      const nameEl = document.createElement("div");
      nameEl.className = "selected-item-name";
      nameEl.textContent = chat.restaurantName || chat.name || chat.phone;

      const phoneEl = document.createElement("div");
      phoneEl.className = "selected-item-phone";
      phoneEl.textContent = chat.phone || chat.cleanPhone;

      info.appendChild(nameEl);
      info.appendChild(phoneEl);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "remove-btn";
      removeBtn.title = "Remove from selection";
      removeBtn.setAttribute("aria-label", "Remove lead");
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        const next = selectedLeads.filter((c) => c.cleanPhone !== chat.cleanPhone);
        selectedLeads = next;
        chrome.storage.local.set({ selectedWhatsAppChats: next });
        renderSelectedLeads();
      });

      row.appendChild(info);
      row.appendChild(removeBtn);
      selectedListEl.appendChild(row);
    });
  }

  btnClearSelected.addEventListener("click", () => {
    selectedLeads = [];
    chrome.storage.local.set({ selectedWhatsAppChats: [] });
    renderSelectedLeads();
  });

  btnImportSelected.addEventListener("click", () => {
    if (selectedLeads.length === 0) return;
    importFeedback.classList.add("hidden");
    importError.classList.add("hidden");
    btnImportSelected.disabled = true;
    btnImportSelected.textContent = "Importing...";

    const leadsPayload = selectedLeads.map((chat) => ({
      restaurantName: chat.restaurantName || chat.name || chat.phone,
      name: chat.name || chat.restaurantName || chat.phone,
      phone: chat.phone,
      city: "Unspecified",
      services: [],
      status: "new",
      source: "whatsapp",
      notes: "Imported via Leadio WhatsApp Sidebar",
    }));

    const assignedPayload = selectedAssignee
      ? {
          id: selectedAssignee.id,
          name: selectedAssignee.name,
          email: selectedAssignee.email,
          initials: selectedAssignee.initials,
        }
      : {
          id: "",
          name: "Unassigned",
          email: "",
          initials: "--",
        };

    chrome.runtime.sendMessage(
      {
        action: "BULK_CREATE_LEADS",
        leads: leadsPayload,
        assignedTo: assignedPayload,
      },
      (res) => {
        btnImportSelected.disabled = false;
        if (res && res.success) {
          const importedCount = res.count || leadsPayload.length;
          selectedLeads = [];
          chrome.storage.local.set({ selectedWhatsAppChats: [] });
          renderSelectedLeads();
          importFeedback.textContent = `Imported ${importedCount} lead${importedCount > 1 ? "s" : ""} into Leadio!`;
          importFeedback.classList.remove("hidden");
          setTimeout(() => importFeedback.classList.add("hidden"), 4000);
        } else {
          btnImportSelected.textContent = `Import ${selectedLeads.length} Lead${selectedLeads.length > 1 ? "s" : ""} to Leadio`;
          importError.textContent = res?.error || "Failed to import leads.";
          importError.classList.remove("hidden");
        }
      }
    );
  });

  // Load initial selected WhatsApp chats & listen for real-time updates
  if (chrome?.storage?.local) {
    chrome.storage.local.get(["selectedWhatsAppChats"], (res) => {
      selectedLeads = Array.isArray(res?.selectedWhatsAppChats)
        ? res.selectedWhatsAppChats
        : [];
      renderSelectedLeads();
    });
  }

  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes.selectedWhatsAppChats) {
        selectedLeads = Array.isArray(changes.selectedWhatsAppChats.newValue)
          ? changes.selectedWhatsAppChats.newValue
          : [];
        renderSelectedLeads();
      }
    });
  }

  // Open CRM Dashboard
  btnOpenCrm.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "GET_SETTINGS" }, (res) => {
      const url = res?.crmUrl || "https://leadio.magicscale.in";
      chrome.tabs.create({ url });
    });
  });

  // Sign Out
  btnLogout.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "AUTH_LOGOUT" }, () => {
      savedOrgId = "";
      renderSignedOut();
    });
  });

  function loadOrganisations() {
    chrome.runtime.sendMessage({ action: "FETCH_ORGANISATIONS" }, (res) => {
      if (res && res.success && Array.isArray(res.organisations) && res.organisations.length > 0) {
        orgList = res.organisations;
        const active =
          orgList.find((o) => o.id === savedOrgId) || orgList[0];
        selectOrganisation(active);
      } else {
        orgList = [];
        orgTriggerAvatar.textContent = "—";
        orgTriggerName.textContent = "No organisations found";
        orgTriggerDot.style.display = "none";
      }
    });
  }

  function checkConnection(cb) {
    connBadge.className = "status-badge offline";
    connText.textContent = "Checking...";

    chrome.runtime.sendMessage({ action: "CHECK_CONNECTION" }, (res) => {
      const ok = Boolean(res && res.success);
      if (ok) {
        connBadge.className = "status-badge online";
        connText.textContent = "Connected";
      } else {
        connBadge.className = "status-badge offline";
        connText.textContent = "Offline";
      }
      if (cb) cb(ok);
    });
  }
});
