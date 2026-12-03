(() => {
  "use strict";

  const MAX_CONTRIBUTION = 5000;
  const API_ENDPOINT = "/api/budget";
  const AUTH_ENDPOINT = "/api/auth";
  const POLL_INTERVAL_MS = 3000;
  const STORAGE_KEY_STATE = "camiguin_2026_budget_state_v3";
  const STORAGE_KEY_LOCAL_ADMIN = "camiguin_2026_local_admin_v1";
  const LEGACY_STORAGE_KEYS = [
    "camiguin_2026_budget_state_v2",
    "camiguin_2026_budget_state_v1",
  ];
  const TRIP_START = new Date("2026-12-12T00:00:00+08:00");
  const TRIP_END = new Date("2026-12-14T23:59:59+08:00");

  const AVATAR_PALETTE = [
    { bg: "#e3f2f4", fg: "#0d4f5c" },
    { bg: "#e2f4ee", fg: "#196b57" },
    { bg: "#fdebe5", fg: "#c54f2d" },
    { bg: "#e3f3fa", fg: "#17698a" },
    { bg: "#fdf1dc", fg: "#a8640b" },
    { bg: "#eee9fa", fg: "#53389e" },
  ];

  const EXPENSE_CATEGORIES = [
    {
      id: "barge",
      name: "Barge Fare",
      desc: "Round-trip (back and forth) — passenger & motorcycle fares",
      placeholder: "e.g., Motorcycle 1 / Passenger fare",
      iconClass: "icon-teal",
      highlight: false,
      badge: null,
      iconSvg: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76" />
          <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6" />
          <path d="M12 10v4" />
          <path d="M12 2v3" />
        </svg>`,
    },
    {
      id: "accommodation",
      name: "Accommodation",
      desc: "Good for 3 Days and 2 Nights",
      placeholder: "e.g., Resort Room 1 (2 nights)",
      iconClass: "icon-emerald",
      highlight: false,
      badge: null,
      iconSvg: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
          <path d="M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6" />
        </svg>`,
    },
    {
      id: "food",
      name: "Food",
      desc: "Breakfast and Dinner only, mag luto lang ta. (lunch is not included)",
      placeholder: "e.g., Day 1 Dinner groceries",
      iconClass: "icon-coral",
      highlight: true,
      badge: { text: "Lunch Not Included", cls: "badge-amber" },
      iconSvg: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </svg>`,
    },
    {
      id: "entrance",
      name: "Entrance Fees",
      desc: "All entrance fees sa mga destinations nga included sa atong itinerary",
      placeholder: "e.g., Katibawasan Falls",
      iconClass: "icon-teal",
      highlight: false,
      badge: null,
      iconSvg: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
          <path d="M13 5v2" />
          <path d="M13 17v2" />
          <path d="M13 11v2" />
        </svg>`,
    },
    {
      id: "boat",
      name: "Boat Rental",
      desc: "White Island and Mantigue Island",
      placeholder: "e.g., White Island boat",
      iconClass: "icon-sky",
      highlight: false,
      badge: null,
      iconSvg: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 20a2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1 2.4 2.4 0 0 1 2-1 2.4 2.4 0 0 1 2 1 2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1 2.4 2.4 0 0 1 2-1 2.4 2.4 0 0 1 2 1 2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1" />
          <path d="M4 18l-1-3h18l-1 3" />
          <path d="M11 12h7l-7-9v9Z" />
          <path d="M8 12H4l4-6v6Z" />
        </svg>`,
    },
    {
      id: "other",
      name: "Other Expenses",
      desc: "Snorkeling gear rental, snacks, and other miscellaneous fees.",
      placeholder: "e.g., Snorkeling gear rental",
      iconClass: "icon-emerald",
      highlight: false,
      badge: { text: "If Necessary", cls: "badge-neutral" },
      iconSvg: `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>`,
    },
  ];

  function createDefaultState() {
    const expenses = {};
    EXPENSE_CATEGORIES.forEach((cat) => {
      expenses[cat.id] = [];
    });

    return {
      contributors: [
        { id: "c1", name: "Wildence", paid: 3000 },
        { id: "c2", name: "Marvin", paid: 2500 },
        { id: "c3", name: "Aljun", paid: 2000 },
        { id: "c4", name: "Niel P.", paid: 2500 },
      ],
      expenses,
    };
  }

  let state = loadState();
  let isAdmin = false;
  let adminConfigured = true;
  let editingContributorId = null;
  let editingExpenseItem = null; // { catId, itemId }
  let allBreakdownsOpen = true;
  let expensesSectionHidden = false;
  const openBreakdowns = new Set();
  const collapsedExpenseCats = new Set();

  // Live Database Sync State
  let backendMode = "connecting"; // "connecting" | "cloud" | "local"
  let serverVersion = null;
  let pollTimer = null;
  let isMutating = false;

  const addDraftSplit = {};
  EXPENSE_CATEGORIES.forEach((cat) => {
    addDraftSplit[cat.id] = { mode: "all", selectedIds: new Set() };
  });

  function setSyncIndicator(mode, label, title) {
    const pill = document.getElementById("sync-status");
    const labelEl = document.getElementById("sync-label");
    if (!pill || !labelEl) return;
    pill.classList.remove("is-connecting", "is-live", "is-saving", "is-local", "is-error");
    pill.classList.add(`is-${mode}`);
    labelEl.textContent = label;
    if (title) pill.title = title;
  }

  function applyAdminModeUI(nextAdmin) {
    isAdmin = Boolean(nextAdmin);
    document.body.classList.toggle("is-admin", isAdmin);

    if (!isAdmin) {
      editingContributorId = null;
      editingExpenseItem = null;
    }

    const headerBtn = document.getElementById("adminHeaderBtn");
    const headerLabel = document.getElementById("adminHeaderLabel");
    const footerBtn = document.getElementById("adminFooterBtn");
    const heroBtn = document.getElementById("heroExpensesBtn");
    const expSub = document.getElementById("expenses-subtitle");
    const contribSub = document.getElementById("contributions-subtitle");

    if (headerBtn) {
      headerBtn.setAttribute("aria-label", isAdmin ? "Log out admin" : "Admin login");
      headerBtn.title = isAdmin ? "Log out admin" : "Admin login";
    }
    if (headerLabel) headerLabel.textContent = isAdmin ? "Log Out" : "Admin";
    if (footerBtn) footerBtn.textContent = isAdmin ? "Log Out Admin" : "Admin Login";
    if (heroBtn) heroBtn.textContent = isAdmin ? "Edit Expenses" : "View Expenses";

    if (expSub) {
      expSub.innerHTML = isAdmin
        ? "Add named items under each category and split them among <strong>all participants</strong> or <strong>specific people only</strong> (e.g., motorcycle vs. passenger barge fares)."
        : "To make everything clear for everyone, here are the shared expenses included in our ₱5,000 contribution.";
    }
    if (contribSub) {
      contribSub.innerHTML = isAdmin
        ? "Add or edit contributors below (<strong>₱5,000 maximum per head</strong>). Shared expenses are automatically deducted from each participant."
        : "Target contribution is <strong>₱5,000 maximum per head</strong>. Shared expenses are automatically deducted from each participant with a full category breakdown.";
    }

    updateComputedViews();
  }

  function syncOpenBreakdowns() {
    if (allBreakdownsOpen) {
      state.contributors.forEach((c) => openBreakdowns.add(c.id));
    }
  }

  function normalizeStateObject(parsed) {
    const defaults = createDefaultState();
    if (!parsed || !Array.isArray(parsed.contributors)) return defaults;

    const cleanContributors = parsed.contributors
      .filter((c) => c && typeof c.name === "string" && c.name.trim())
      .map((c, idx) => ({
        id: String(c.id || `c_${Date.now()}_${idx}`),
        name: c.name.trim(),
        paid: clampAmount(c.paid, 0, MAX_CONTRIBUTION),
      }));

    const validIdSet = new Set(cleanContributors.map((c) => c.id));
    const cleanExpenses = {};

    EXPENSE_CATEGORIES.forEach((cat) => {
      const savedCat = parsed.expenses && parsed.expenses[cat.id];
      if (Array.isArray(savedCat)) {
        cleanExpenses[cat.id] = savedCat
          .filter((item) => item && typeof item.name === "string" && item.name.trim())
          .map((item, idx) => {
            const splitMode = item.splitMode === "custom" ? "custom" : "all";
            const rawIds = Array.isArray(item.participantIds) ? item.participantIds : [];
            const participantIds = rawIds.map(String).filter((id) => validIdSet.has(id));
            return {
              id: String(item.id || `e_${cat.id}_${Date.now()}_${idx}`),
              name: item.name.trim(),
              amount: clampAmount(item.amount, 0, 10000000),
              splitMode,
              participantIds,
            };
          })
          .filter((item) => item.amount > 0);
      } else if (savedCat && Number(savedCat.amount) > 0) {
        cleanExpenses[cat.id] = [
          {
            id: `e_${cat.id}_migrated`,
            name:
              typeof savedCat.note === "string" && savedCat.note.trim()
                ? savedCat.note.trim()
                : cat.name,
            amount: clampAmount(savedCat.amount, 0, 10000000),
            splitMode: "all",
            participantIds: [],
          },
        ];
      } else {
        cleanExpenses[cat.id] = [];
      }
    });

    return { contributors: cleanContributors, expenses: cleanExpenses };
  }

  function loadState() {
    const defaults = createDefaultState();
    try {
      let raw = localStorage.getItem(STORAGE_KEY_STATE);
      if (!raw) {
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
          raw = localStorage.getItem(legacyKey);
          if (raw) break;
        }
      }
      if (!raw) return defaults;
      return normalizeStateObject(JSON.parse(raw));
    } catch {
      return defaults;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  // =========================================================================
  // Admin Modal & Auth Flow
  // =========================================================================

  function openAdminModal(initialError = "") {
    const modal = document.getElementById("admin-modal");
    const passInput = document.getElementById("admin-password");
    const errEl = document.getElementById("admin-login-error");
    const hintEl = document.getElementById("admin-modal-hint");
    if (!modal) return;

    if (errEl) errEl.textContent = initialError;
    if (hintEl) {
      if (backendMode === "local") {
        hintEl.textContent =
          "Local preview mode: use username \"admin\" and password \"admin\" to test editing locally.";
      } else if (!adminConfigured) {
        hintEl.textContent =
          "Setup needed: add ADMIN_PASSWORD in Vercel → Settings → Environment Variables, then Redeploy.";
      } else {
        hintEl.textContent = "";
      }
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (passInput) {
      passInput.value = "";
      setTimeout(() => passInput.focus(), 40);
    }
  }

  function closeAdminModal() {
    const modal = document.getElementById("admin-modal");
    const errEl = document.getElementById("admin-login-error");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (errEl) errEl.textContent = "";
  }

  async function handleAdminLogout() {
    if (backendMode === "cloud") {
      try {
        await fetch(AUTH_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
        });
      } catch {
        // Proceed with local UI lock
      }
    } else {
      try {
        sessionStorage.removeItem(STORAGE_KEY_LOCAL_ADMIN);
      } catch {
        // Ignore
      }
    }
    applyAdminModeUI(false);
    showToast("Logged out — Viewer mode active.");
  }

  function bindAdminAuthEvents() {
    const headerBtn = document.getElementById("adminHeaderBtn");
    const footerBtn = document.getElementById("adminFooterBtn");
    const bannerLogoutBtn = document.getElementById("adminLogoutBannerBtn");
    const modal = document.getElementById("admin-modal");
    const closeBtn = document.getElementById("adminModalClose");
    const form = document.getElementById("admin-login-form");
    const passInput = document.getElementById("admin-password");
    const userInput = document.getElementById("admin-username");
    const togglePassBtn = document.getElementById("togglePassBtn");
    const errEl = document.getElementById("admin-login-error");
    const submitBtn = document.getElementById("adminLoginSubmit");

    function onTriggerClick() {
      if (isAdmin) {
        handleAdminLogout();
      } else {
        openAdminModal();
      }
    }

    if (headerBtn) headerBtn.addEventListener("click", onTriggerClick);
    if (footerBtn) footerBtn.addEventListener("click", onTriggerClick);
    if (bannerLogoutBtn) bannerLogoutBtn.addEventListener("click", handleAdminLogout);
    if (closeBtn) closeBtn.addEventListener("click", closeAdminModal);

    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeAdminModal();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && modal.classList.contains("is-open")) {
        closeAdminModal();
      }
    });

    if (togglePassBtn && passInput) {
      togglePassBtn.addEventListener("click", () => {
        const show = passInput.type === "password";
        passInput.type = show ? "text" : "password";
        togglePassBtn.textContent = show ? "Hide" : "Show";
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = userInput ? userInput.value.trim() : "admin";
        const password = passInput ? passInput.value : "";

        if (!username || !password) {
          if (errEl) errEl.textContent = "Please enter both username and password.";
          return;
        }

        if (backendMode === "local") {
          if (username.toLowerCase() === "admin" && password === "admin") {
            try {
              sessionStorage.setItem(STORAGE_KEY_LOCAL_ADMIN, "1");
            } catch {
              // Ignore
            }
            closeAdminModal();
            applyAdminModeUI(true);
            showToast("Admin mode unlocked (Local preview)!");
          } else if (errEl) {
            errEl.textContent = "Invalid local credentials (use admin / admin).";
          }
          return;
        }

        if (errEl) errEl.textContent = "";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Signing in...";
        }

        try {
          const res = await fetch(AUTH_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "login", username, password }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.authenticated) {
            if (errEl) errEl.textContent = data.error || "Invalid admin credentials.";
            return;
          }

          adminConfigured = true;
          closeAdminModal();
          applyAdminModeUI(true);
          showToast("Admin mode unlocked!");
        } catch {
          if (errEl) errEl.textContent = "Network error — could not verify admin login.";
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Unlock Admin Mode";
          }
        }
      });
    }
  }

  // =========================================================================
  // Cloud Real-Time Database Sync (/api/budget) with Local Fallback
  // =========================================================================

  function applyRemoteState(data, { notify = false, focusCatId = null } = {}) {
    const prevIds = new Set(state.contributors.map((c) => c.id));
    state = normalizeStateObject(data);
    if (typeof data.version === "number") {
      serverVersion = data.version;
    }

    if (allBreakdownsOpen) {
      state.contributors.forEach((c) => {
        if (!prevIds.has(c.id)) openBreakdowns.add(c.id);
      });
    }

    const validIds = new Set(state.contributors.map((c) => c.id));
    EXPENSE_CATEGORIES.forEach((cat) => {
      addDraftSplit[cat.id].selectedIds.forEach((id) => {
        if (!validIds.has(id)) addDraftSplit[cat.id].selectedIds.delete(id);
      });
    });

    if (editingContributorId && !validIds.has(editingContributorId)) {
      editingContributorId = null;
    }

    saveState();
    updateComputedViews(focusCatId);
    syncToggleAllButtonLabel();

    if (notify) {
      showToast("Live update received!");
    }
  }

  async function initCloudSync() {
    if (window.location.protocol === "file:") {
      backendMode = "local";
      setSyncIndicator("local", "Local", "Opened locally — saved in this browser only");
      restoreLocalAdminSession();
      return;
    }

    setSyncIndicator("connecting", "Syncing", "Connecting to live database...");
    try {
      const [budgetRes, authRes] = await Promise.all([
        fetch(API_ENDPOINT, { cache: "no-store" }),
        fetch(AUTH_ENDPOINT, { cache: "no-store" }).catch(() => null),
      ]);

      const contentType = budgetRes.headers.get("content-type") || "";
      if (!budgetRes.ok || !contentType.includes("application/json")) {
        throw new Error(`API unavailable (${budgetRes.status})`);
      }
      const data = await budgetRes.json();
      if (!data || !Array.isArray(data.contributors)) {
        throw new Error("Invalid API response");
      }

      backendMode = "cloud";
      if (authRes && authRes.ok) {
        const authData = await authRes.json().catch(() => null);
        if (authData) {
          adminConfigured = Boolean(authData.configured);
          applyAdminModeUI(Boolean(authData.authenticated));
        }
      }

      applyRemoteState(data, { notify: false });
      setSyncIndicator("live", "Live", "Connected to live PostgreSQL database — auto-syncing");
      startPolling();
    } catch {
      backendMode = "local";
      setSyncIndicator("local", "Local", "Local preview mode — deploy on Vercel with Postgres for live sync");
      restoreLocalAdminSession();
    }
  }

  function restoreLocalAdminSession() {
    try {
      if (sessionStorage.getItem(STORAGE_KEY_LOCAL_ADMIN) === "1") {
        applyAdminModeUI(true);
      }
    } catch {
      // Ignore
    }
  }

  async function pollServer() {
    if (backendMode !== "cloud" || document.hidden || isMutating) return;
    try {
      const qs = serverVersion !== null ? `?since=${encodeURIComponent(serverVersion)}` : "";
      const res = await fetch(`${API_ENDPOINT}${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.unchanged) {
        setSyncIndicator("live", "Live", "Connected to live PostgreSQL database — auto-syncing");
        return;
      }
      if (data && Array.isArray(data.contributors)) {
        const versionChanged =
          serverVersion !== null && typeof data.version === "number" && data.version !== serverVersion;
        applyRemoteState(data, { notify: versionChanged });
        setSyncIndicator("live", "Live", "Connected to live PostgreSQL database — auto-syncing");
      }
    } catch {
      setSyncIndicator("error", "Offline", "Connection lost — retrying automatically");
    }
  }

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(pollServer, POLL_INTERVAL_MS);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) pollServer();
    });
    window.addEventListener("focus", pollServer);
    window.addEventListener("online", pollServer);
  }

  async function mutateCloud(action, payload, { focusCatId = null, onError = null } = {}) {
    if (!isAdmin) {
      openAdminModal("Admin login required to make changes.");
      return false;
    }

    isMutating = true;
    setSyncIndicator("saving", "Saving...", "Syncing change to database...");
    try {
      const res = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        applyAdminModeUI(false);
        openAdminModal("Admin session expired — please sign in again.");
        setSyncIndicator("live", "Live", "Connected to live PostgreSQL database");
        return false;
      }

      if (!res.ok) {
        const msg = data.error || "Could not save change.";
        if (onError) onError(msg);
        else showToast(msg);
        setSyncIndicator("live", "Live", "Connected to live PostgreSQL database");
        return false;
      }

      applyRemoteState(data, { notify: false, focusCatId });
      setSyncIndicator("live", "Live", "Connected to live PostgreSQL database — synced");
      return true;
    } catch {
      const msg = "Connection error — could not save to database.";
      if (onError) onError(msg);
      else showToast(msg);
      setSyncIndicator("error", "Offline", "Could not reach database");
      return false;
    } finally {
      isMutating = false;
    }
  }

  function clampAmount(val, min, max) {
    const num = Number(val);
    if (!Number.isFinite(num) || num < min) return min;
    if (num > max) return max;
    return Math.round(num * 100) / 100;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPeso(amount, withSign = false) {
    const rounded = Math.round(amount * 100) / 100;
    const abs = Math.abs(rounded);
    const isWhole = Math.abs(abs - Math.round(abs)) < 0.005;
    const formatted = abs.toLocaleString("en-PH", {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    });
    if (rounded < -0.005) return `-₱${formatted}`;
    if (withSign && rounded > 0.005) return `+₱${formatted}`;
    return `₱${formatted}`;
  }

  function getInitials(name) {
    return (
      name
        .replace(/\./g, "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("") || "?"
    );
  }

  function getAvatarStyle(index) {
    return AVATAR_PALETTE[index % AVATAR_PALETTE.length];
  }

  function getItemAssignedContributors(item) {
    if (item.splitMode !== "custom") {
      return state.contributors;
    }
    const idSet = new Set(item.participantIds || []);
    return state.contributors.filter((c) => idSet.has(c.id));
  }

  function describeItemSplit(item, assigned) {
    if (!assigned.length) {
      return {
        label: isAdmin ? "Unassigned (0 selected — click Edit)" : "Unassigned",
        cls: "is-warning",
        sharePerPerson: 0,
      };
    }

    const share = item.amount / assigned.length;
    if (item.splitMode !== "custom") {
      return {
        label: `All (${assigned.length}) · ${formatPeso(share)} / head`,
        cls: "",
        sharePerPerson: share,
      };
    }

    if (assigned.length === 1) {
      return {
        label: `Only ${assigned[0].name} · ${formatPeso(share)}`,
        cls: "is-custom",
        sharePerPerson: share,
      };
    }

    const names =
      assigned.length <= 3
        ? assigned.map((c) => c.name).join(", ")
        : `${assigned.slice(0, 2).map((c) => c.name).join(", ")} +${assigned.length - 2}`;

    return {
      label: `${names} (${assigned.length}) · ${formatPeso(share)} / ea`,
      cls: "is-custom",
      sharePerPerson: share,
    };
  }

  function computeTotals() {
    const participantCount = state.contributors.length;
    const totalCollected = state.contributors.reduce((sum, c) => sum + c.paid, 0);

    const categoryTotals = {};
    const categoryHasCustom = {};
    let totalExpenses = 0;
    let hasAnyCustomSplit = false;

    const perContributor = {};
    state.contributors.forEach((c) => {
      perContributor[c.id] = {
        totalDeducted: 0,
        byCategory: {},
        itemsByCategory: {},
      };
      EXPENSE_CATEGORIES.forEach((cat) => {
        perContributor[c.id].byCategory[cat.id] = 0;
        perContributor[c.id].itemsByCategory[cat.id] = [];
      });
    });

    EXPENSE_CATEGORIES.forEach((cat) => {
      const items = state.expenses[cat.id] || [];
      let catSum = 0;
      let catCustom = false;

      items.forEach((item) => {
        catSum += item.amount;
        if (item.splitMode === "custom") {
          catCustom = true;
          hasAnyCustomSplit = true;
        }
        const assigned = getItemAssignedContributors(item);
        if (assigned.length > 0) {
          const share = item.amount / assigned.length;
          assigned.forEach((person) => {
            const ledger = perContributor[person.id];
            if (!ledger) return;
            ledger.byCategory[cat.id] += share;
            ledger.totalDeducted += share;
            ledger.itemsByCategory[cat.id].push({
              item,
              share,
              splitCount: assigned.length,
              isCustom: item.splitMode === "custom",
              assignedNames: assigned.map((a) => a.name),
            });
          });
        }
      });

      categoryTotals[cat.id] = Math.round(catSum * 100) / 100;
      categoryHasCustom[cat.id] = catCustom;
      totalExpenses += catSum;
    });

    totalExpenses = Math.round(totalExpenses * 100) / 100;
    const avgPerHead = participantCount > 0 ? totalExpenses / participantCount : 0;
    const poolNet = totalCollected - totalExpenses;

    return {
      participantCount,
      totalCollected,
      totalExpenses,
      avgPerHead,
      poolNet,
      hasAnyCustomSplit,
      categoryTotals,
      categoryHasCustom,
      perContributor,
    };
  }

  function renderSplitSelectorHtml(prefix, mode, selectedSet) {
    const count = state.contributors.length;
    const chipsHtml = count
      ? state.contributors
          .map((c) => {
            const isSel = selectedSet.has(c.id);
            return `
              <label class="person-chip ${isSel ? "is-selected" : ""}" data-chip-label>
                <input
                  type="checkbox"
                  name="${prefix}_people"
                  value="${c.id}"
                  ${isSel ? "checked" : ""}
                />
                <span class="person-chip-check" aria-hidden="true">${isSel ? "✓" : ""}</span>
                <span>${escapeHtml(c.name)}</span>
              </label>
            `;
          })
          .join("")
      : `<span class="split-empty-note">Add participants below first to select specific people.</span>`;

    return `
      <div class="split-control" data-split-control="${prefix}">
        <div class="split-mode-row">
          <span class="split-label">Split among</span>
          <div class="split-mode-pills" role="group" aria-label="Split mode">
            <button
              type="button"
              class="btn-split-mode ${mode === "all" ? "is-active" : ""}"
              data-split-mode="all"
              aria-pressed="${String(mode === "all")}"
            >All (${count})</button>
            <button
              type="button"
              class="btn-split-mode ${mode === "custom" ? "is-active" : ""}"
              data-split-mode="custom"
              aria-pressed="${String(mode === "custom")}"
            >Select people</button>
          </div>
        </div>
        <div class="split-people-picker ${mode === "custom" ? "is-open" : ""}" data-people-picker>
          ${chipsHtml}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 1. Render Expense Categories (Read-Only for Viewers, Editable for Admin)
  // =========================================================================

  function renderExpensesGrid(totals, focusCatId = null) {
    const gridEl = document.getElementById("expenses-grid");
    if (!gridEl) return;

    const drafts = {};
    gridEl.querySelectorAll("[data-expense-add-form]").forEach((form) => {
      const catId = form.getAttribute("data-expense-add-form");
      const nameEl = form.querySelector("input[name='itemName']");
      const amtEl = form.querySelector("input[name='itemAmount']");
      if (catId && (nameEl || amtEl)) {
        drafts[catId] = {
          name: nameEl ? nameEl.value : "",
          amount: amtEl ? amtEl.value : "",
        };
      }
    });

    gridEl.innerHTML = EXPENSE_CATEGORIES.map((cat) => {
      const items = state.expenses[cat.id] || [];
      const catTotal = totals.categoryTotals[cat.id] || 0;
      const catHasCustom = totals.categoryHasCustom[cat.id];
      const badgeHtml = cat.badge
        ? `<span class="mini-badge ${cat.badge.cls}">${cat.badge.text}</span>`
        : "";

      let headerChipText = "No participants";
      if (totals.participantCount > 0) {
        if (catHasCustom) {
          headerChipText = "Custom split";
        } else {
          headerChipText = `${formatPeso(catTotal / totals.participantCount)} / head`;
        }
      }

      const emptyMsg = isAdmin
        ? "No items yet — add a name and amount below."
        : "No expenses recorded yet.";

      const itemsHtml = items.length
        ? items
            .map((item) => {
              const isEditingThis =
                isAdmin &&
                editingExpenseItem &&
                editingExpenseItem.catId === cat.id &&
                editingExpenseItem.itemId === item.id;

              if (isEditingThis) {
                const editSelected = new Set(
                  item.splitMode === "custom" ? item.participantIds || [] : []
                );
                return `
                  <li>
                    <form class="expense-item-edit-form" data-item-edit-form="${cat.id}" data-item-id="${item.id}" novalidate>
                      <input
                        type="text"
                        name="editItemName"
                        class="field-input"
                        value="${escapeHtml(item.name)}"
                        placeholder="Expense name"
                        maxlength="60"
                        required
                      />
                      ${renderSplitSelectorHtml(
                        `edit_${item.id}`,
                        item.splitMode === "custom" ? "custom" : "all",
                        editSelected
                      )}
                      <div class="expense-item-edit-bottom">
                        <div class="peso-input-wrap">
                          <span class="peso-prefix" aria-hidden="true">₱</span>
                          <input
                            type="number"
                            name="editItemAmount"
                            class="field-input has-prefix"
                            value="${item.amount}"
                            min="0.01"
                            step="any"
                            inputmode="decimal"
                            required
                          />
                        </div>
                        <button type="submit" class="btn-save-edit">Save</button>
                        <button type="button" class="btn-cancel-edit" data-cancel-item-edit>Cancel</button>
                      </div>
                      <p class="expense-form-error" data-item-edit-error role="alert"></p>
                    </form>
                  </li>
                `;
              }

              const assigned = getItemAssignedContributors(item);
              const splitInfo = describeItemSplit(item, assigned);
              const itemActionsHtml = isAdmin
                ? `
                    <button
                      type="button"
                      class="btn-item-icon"
                      data-edit-item-cat="${cat.id}"
                      data-edit-item-id="${item.id}"
                      aria-label="Edit ${escapeHtml(item.name)}"
                    >Edit</button>
                    <button
                      type="button"
                      class="btn-item-icon btn-item-del"
                      data-del-item-cat="${cat.id}"
                      data-del-item-id="${item.id}"
                      aria-label="Delete ${escapeHtml(item.name)}"
                    >×</button>
                  `
                : "";

              return `
                <li class="expense-item-row">
                  <div class="expense-item-info">
                    <span class="expense-item-name">${escapeHtml(item.name)}</span>
                    <span class="expense-item-share ${splitInfo.cls}">${escapeHtml(splitInfo.label)}</span>
                  </div>
                  <div class="expense-item-right">
                    <span class="expense-item-amt">${formatPeso(item.amount)}</span>
                    ${itemActionsHtml}
                  </div>
                </li>
              `;
            })
            .join("")
        : `<li class="expense-empty-hint">${emptyMsg}</li>`;

      const draft = drafts[cat.id] || { name: "", amount: "" };
      const clearDraft = focusCatId === cat.id;
      const splitState = addDraftSplit[cat.id] || { mode: "all", selectedIds: new Set() };
      const isCollapsed = collapsedExpenseCats.has(cat.id);

      const addFormHtml = isAdmin
        ? `
            <form class="expense-add-form" data-expense-add-form="${cat.id}" novalidate>
              <input
                type="text"
                name="itemName"
                class="field-input"
                aria-label="${cat.name} item name"
                placeholder="${cat.placeholder}"
                value="${clearDraft ? "" : escapeHtml(draft.name)}"
                maxlength="60"
                autocomplete="off"
                required
              />
              <div class="expense-add-bottom">
                <div class="peso-input-wrap">
                  <span class="peso-prefix" aria-hidden="true">₱</span>
                  <input
                    type="number"
                    name="itemAmount"
                    class="field-input has-prefix"
                    aria-label="${cat.name} item amount in pesos"
                    placeholder="Amount"
                    value="${clearDraft ? "" : escapeHtml(draft.amount)}"
                    min="0.01"
                    step="any"
                    inputmode="decimal"
                    required
                  />
                </div>
                <button type="submit" class="btn-add-expense-item">+ Add</button>
              </div>
              ${renderSplitSelectorHtml(`add_${cat.id}`, splitState.mode, splitState.selectedIds)}
              <p class="expense-form-error" data-add-error="${cat.id}" role="alert"></p>
            </form>
          `
        : "";

      return `
        <article class="expense-card ${cat.highlight ? "expense-card-highlight" : ""} ${isCollapsed ? "is-collapsed" : ""}" data-cat-id="${cat.id}">
          <div class="expense-card-top">
            <div class="card-icon ${cat.iconClass}" aria-hidden="true">${cat.iconSvg}</div>
            <div class="card-body">
              <div class="card-title-row">
                <h3 class="card-title">${cat.name}</h3>
                ${badgeHtml}
              </div>
            </div>
          </div>

          <div class="expense-editor">
            <div class="expense-cat-summary">
              <div class="expense-cat-total-wrap">
                <span class="expense-cat-total-label">Category Total (${items.length} ${items.length === 1 ? "item" : "items"})</span>
                <span class="expense-cat-total" data-cat-total="${cat.id}">${formatPeso(catTotal)}</span>
              </div>
              <div class="expense-cat-summary-right">
                <span class="expense-per-head-chip" data-per-head-chip="${cat.id}">${headerChipText}</span>
                <button
                  type="button"
                  class="btn-cat-toggle"
                  data-cat-toggle="${cat.id}"
                  aria-expanded="${String(!isCollapsed)}"
                  aria-label="${isCollapsed ? "Show" : "Hide"} ${cat.name} items"
                >
                  <span>${isCollapsed ? "Show" : "Hide"}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="18 15 12 9 6 15"></polyline>
                  </svg>
                </button>
              </div>
            </div>

            <div class="expense-collapsible">
              <ul class="expense-items-list" data-items-list="${cat.id}">
                ${itemsHtml}
              </ul>
              ${addFormHtml}
            </div>
          </div>
        </article>
      `;
    }).join("");

    bindExpenseGridEvents(gridEl);

    if (isAdmin && focusCatId) {
      const nextInput = gridEl.querySelector(
        `[data-expense-add-form="${focusCatId}"] input[name="itemName"]`
      );
      if (nextInput) nextInput.focus();
    }
  }

  function bindSplitControlEvents(container, onModeChange = null, onSelectionChange = null) {
    container.querySelectorAll("[data-split-control]").forEach((ctrl) => {
      const modeBtns = ctrl.querySelectorAll("[data-split-mode]");
      const picker = ctrl.querySelector("[data-people-picker]");

      modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextMode = btn.getAttribute("data-split-mode");
          modeBtns.forEach((b) => {
            const active = b.getAttribute("data-split-mode") === nextMode;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
          });
          if (picker) {
            picker.classList.toggle("is-open", nextMode === "custom");
          }
          if (onModeChange) onModeChange(ctrl, nextMode);
        });
      });

      ctrl.querySelectorAll("input[type='checkbox']").forEach((cb) => {
        cb.addEventListener("change", () => {
          const label = cb.closest("[data-chip-label]");
          if (label) {
            label.classList.toggle("is-selected", cb.checked);
            const checkEl = label.querySelector(".person-chip-check");
            if (checkEl) checkEl.textContent = cb.checked ? "✓" : "";
          }
          if (onSelectionChange) onSelectionChange(ctrl, cb.value, cb.checked);
        });
      });
    });
  }

  function readSplitFromForm(form) {
    const activeBtn = form.querySelector(".btn-split-mode.is-active");
    const splitMode =
      activeBtn && activeBtn.getAttribute("data-split-mode") === "custom"
        ? "custom"
        : "all";
    const participantIds =
      splitMode === "custom"
        ? Array.from(form.querySelectorAll("[data-people-picker] input[type='checkbox']:checked")).map(
            (cb) => cb.value
          )
        : [];
    return { splitMode, participantIds };
  }

  function bindExpenseGridEvents(gridEl) {
    gridEl.querySelectorAll("[data-cat-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const catId = btn.getAttribute("data-cat-toggle");
        const card = btn.closest(".expense-card");
        if (!catId || !card) return;
        const willCollapse = !collapsedExpenseCats.has(catId);
        if (willCollapse) collapsedExpenseCats.add(catId);
        else collapsedExpenseCats.delete(catId);
        card.classList.toggle("is-collapsed", willCollapse);
        btn.setAttribute("aria-expanded", String(!willCollapse));
        const labelSpan = btn.querySelector("span");
        if (labelSpan) labelSpan.textContent = willCollapse ? "Show" : "Hide";
      });
    });

    if (!isAdmin) return;

    gridEl.querySelectorAll("[data-expense-add-form]").forEach((form) => {
      const catId = form.getAttribute("data-expense-add-form");
      bindSplitControlEvents(
        form,
        (_ctrl, nextMode) => {
          addDraftSplit[catId].mode = nextMode;
        },
        (_ctrl, personId, checked) => {
          if (checked) addDraftSplit[catId].selectedIds.add(personId);
          else addDraftSplit[catId].selectedIds.delete(personId);
        }
      );

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nameInput = form.querySelector("input[name='itemName']");
        const amtInput = form.querySelector("input[name='itemAmount']");
        const errEl = form.querySelector(`[data-add-error="${catId}"]`);

        const name = nameInput ? nameInput.value.trim() : "";
        const rawAmt = amtInput ? amtInput.value.trim() : "";
        const amt = Number(rawAmt);
        const { splitMode, participantIds } = readSplitFromForm(form);

        if (!name) {
          if (errEl) errEl.textContent = "Please enter an expense name.";
          if (nameInput) nameInput.focus();
          return;
        }
        if (rawAmt === "" || !Number.isFinite(amt) || amt <= 0) {
          if (errEl) errEl.textContent = "Please enter an amount greater than ₱0.";
          if (amtInput) amtInput.focus();
          return;
        }
        if (splitMode === "custom" && participantIds.length === 0) {
          if (errEl) errEl.textContent = "Select at least 1 participant to split this expense.";
          return;
        }

        const cleanAmt = clampAmount(amt, 0.01, 10000000);
        const catMeta = EXPENSE_CATEGORIES.find((c) => c.id === catId);

        if (backendMode === "cloud") {
          addDraftSplit[catId] = { mode: "all", selectedIds: new Set() };
          const ok = await mutateCloud(
            "add_expense",
            { categoryId: catId, name, amount: cleanAmt, splitMode, participantIds },
            {
              focusCatId: catId,
              onError: (msg) => {
                if (errEl) errEl.textContent = msg;
              },
            }
          );
          if (ok) {
            showToast(
              `Added "${name}" (${formatPeso(cleanAmt)}) to ${catMeta ? catMeta.name : "expenses"}!`
            );
          }
          return;
        }

        const newItem = {
          id: `e_${catId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          name,
          amount: cleanAmt,
          splitMode,
          participantIds,
        };
        state.expenses[catId].push(newItem);
        if (nameInput) nameInput.value = "";
        if (amtInput) amtInput.value = "";
        addDraftSplit[catId] = { mode: "all", selectedIds: new Set() };

        saveState();
        updateComputedViews(catId);
        showToast(
          `Added "${name}" (${formatPeso(cleanAmt)}) to ${catMeta ? catMeta.name : "expenses"}!`
        );
      });
    });

    gridEl.querySelectorAll("[data-item-edit-form]").forEach((form) => {
      bindSplitControlEvents(form);

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const catId = form.getAttribute("data-item-edit-form");
        const itemId = form.getAttribute("data-item-id");
        const nameInput = form.querySelector("input[name='editItemName']");
        const amtInput = form.querySelector("input[name='editItemAmount']");
        const errEl = form.querySelector("[data-item-edit-error]");

        const name = nameInput ? nameInput.value.trim() : "";
        const rawAmt = amtInput ? amtInput.value.trim() : "";
        const amt = Number(rawAmt);
        const { splitMode, participantIds } = readSplitFromForm(form);

        if (!name) {
          if (errEl) errEl.textContent = "Please enter an expense name.";
          if (nameInput) nameInput.focus();
          return;
        }
        if (rawAmt === "" || !Number.isFinite(amt) || amt <= 0) {
          if (errEl) errEl.textContent = "Enter an amount greater than ₱0.";
          if (amtInput) amtInput.focus();
          return;
        }
        if (splitMode === "custom" && participantIds.length === 0) {
          if (errEl) errEl.textContent = "Select at least 1 participant.";
          return;
        }

        const cleanAmt = clampAmount(amt, 0.01, 10000000);
        editingExpenseItem = null;

        if (backendMode === "cloud") {
          const ok = await mutateCloud(
            "update_expense",
            { id: itemId, categoryId: catId, name, amount: cleanAmt, splitMode, participantIds },
            {
              onError: (msg) => {
                if (errEl) errEl.textContent = msg;
              },
            }
          );
          if (ok) showToast(`Updated "${name}" (${formatPeso(cleanAmt)})`);
          return;
        }

        const item = (state.expenses[catId] || []).find((it) => it.id === itemId);
        if (item) {
          item.name = name;
          item.amount = cleanAmt;
          item.splitMode = splitMode;
          item.participantIds = participantIds;
        }
        saveState();
        updateComputedViews();
        showToast(`Updated "${name}" (${formatPeso(cleanAmt)})`);
      });
    });

    gridEl.querySelectorAll("[data-edit-item-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const catId = btn.getAttribute("data-edit-item-cat");
        const itemId = btn.getAttribute("data-edit-item-id");
        editingExpenseItem = { catId, itemId };
        updateComputedViews();
      });
    });

    gridEl.querySelectorAll("[data-cancel-item-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingExpenseItem = null;
        updateComputedViews();
      });
    });

    gridEl.querySelectorAll("[data-del-item-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const catId = btn.getAttribute("data-del-item-cat");
        const itemId = btn.getAttribute("data-del-item-id");
        const existing = (state.expenses[catId] || []).find((it) => it.id === itemId);

        if (
          editingExpenseItem &&
          editingExpenseItem.catId === catId &&
          editingExpenseItem.itemId === itemId
        ) {
          editingExpenseItem = null;
        }

        if (backendMode === "cloud") {
          const ok = await mutateCloud("delete_expense", { id: itemId });
          if (ok && existing) showToast(`Removed "${existing.name}"`);
          return;
        }

        state.expenses[catId] = (state.expenses[catId] || []).filter(
          (it) => it.id !== itemId
        );
        saveState();
        updateComputedViews();
        if (existing) showToast(`Removed "${existing.name}"`);
      });
    });
  }

  // =========================================================================
  // 2. Render Summaries & Per-Contributor Breakdown Cards
  // =========================================================================

  function updateComputedViews(focusCatId = null) {
    const totals = computeTotals();

    renderExpensesGrid(totals, focusCatId);

    const expTotalEl = document.getElementById("exp-total");
    const expPerHeadEl = document.getElementById("exp-per-head");
    const expPerHeadLabelEl = document.getElementById("exp-per-head-label");
    const expPoolLabelEl = document.getElementById("exp-pool-label");
    const expPoolNetEl = document.getElementById("exp-pool-net");

    if (expTotalEl) expTotalEl.textContent = formatPeso(totals.totalExpenses);
    if (expPerHeadEl) expPerHeadEl.textContent = formatPeso(totals.avgPerHead);
    if (expPerHeadLabelEl) {
      expPerHeadLabelEl.innerHTML = totals.hasAnyCustomSplit
        ? `Avg Share / Participant (<span id="exp-participant-count">${totals.participantCount}</span>)`
        : `Equal Share / Participant (<span id="exp-participant-count">${totals.participantCount}</span>)`;
    }
    if (expPoolLabelEl && expPoolNetEl) {
      if (totals.poolNet >= -0.005) {
        expPoolLabelEl.textContent = "Remaining Group Pool";
        expPoolNetEl.textContent = formatPeso(totals.poolNet);
        expPoolNetEl.className = "exp-sum-value text-emerald";
      } else {
        expPoolLabelEl.textContent = "Group Shortfall (Needed)";
        expPoolNetEl.textContent = formatPeso(totals.poolNet);
        expPoolNetEl.className = "exp-sum-value text-coral";
      }
    }

    const totalCollectedEl = document.getElementById("total-collected");
    const summaryExpensesEl = document.getElementById("summary-expenses");
    const summaryPerHeadEl = document.getElementById("summary-per-head");
    const summaryPerHeadLabelEl = document.getElementById("summary-per-head-label");
    const contributorCountEl = document.getElementById("contributor-count");

    if (totalCollectedEl) totalCollectedEl.textContent = formatPeso(totals.totalCollected);
    if (summaryExpensesEl) summaryExpensesEl.textContent = formatPeso(totals.totalExpenses);
    if (summaryPerHeadEl) summaryPerHeadEl.textContent = formatPeso(totals.avgPerHead);
    if (summaryPerHeadLabelEl) {
      summaryPerHeadLabelEl.textContent = totals.hasAnyCustomSplit
        ? "Avg / Head"
        : "Deducted / Head";
    }
    if (contributorCountEl) contributorCountEl.textContent = String(totals.participantCount);

    renderContributors(totals);
  }

  function renderContributors(totals) {
    const listEl = document.getElementById("contributors-list");
    if (!listEl) return;

    if (!state.contributors.length) {
      listEl.innerHTML = `
        <div class="empty-state-card">
          ${
            isAdmin
              ? "No participants added yet. Use the <strong>Add Contributor</strong> form above to start tracking contributions and expense splits."
              : "No participants recorded yet."
          }
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.contributors
      .map((person, index) => {
        const avatar = getAvatarStyle(index);
        const pct = Math.min(100, Math.round((person.paid / MAX_CONTRIBUTION) * 100));
        const remToCap = Math.max(0, MAX_CONTRIBUTION - person.paid);
        const capLabel =
          remToCap > 0
            ? `${formatPeso(remToCap)} left to ₱5,000 cap`
            : "Paid full ₱5,000 max";

        const ledger = totals.perContributor[person.id];
        const deducted = ledger ? ledger.totalDeducted : 0;
        const net = Math.round((person.paid - deducted) * 100) / 100;

        let netClass = "val-even";
        let netRowClass = "is-even";
        let netStatusText = "Settled / Even";
        if (net > 0.005) {
          netClass = "val-excess";
          netRowClass = "is-excess";
          netStatusText =
            totals.totalExpenses > 0 ? "Excess / Refundable" : "Available Credit";
        } else if (net < -0.005) {
          netClass = "val-deficit";
          netRowClass = "is-deficit";
          netStatusText = "Additional Needed (Kulang)";
        }

        const isEditing = isAdmin && editingContributorId === person.id;
        const isBreakdownOpen = openBreakdowns.has(person.id);

        const contribActionsHtml = isAdmin
          ? `
              <div class="contrib-actions">
                <button type="button" class="btn-card-action" data-edit-btn="${person.id}">
                  ${isEditing ? "Editing" : "Edit"}
                </button>
                <button type="button" class="btn-card-action btn-card-remove" data-remove-btn="${person.id}" aria-label="Remove ${escapeHtml(person.name)}">
                  Remove
                </button>
              </div>
            `
          : "";

        const editPanelHtml = isEditing
          ? `
            <form class="contrib-edit-panel" data-edit-form="${person.id}" novalidate>
              <div class="edit-row">
                <div class="field-group">
                  <label class="field-label" for="edit-name-${person.id}">Name</label>
                  <input
                    type="text"
                    id="edit-name-${person.id}"
                    class="field-input"
                    name="name"
                    value="${escapeHtml(person.name)}"
                    maxlength="40"
                    required
                  />
                </div>
                <div class="field-group">
                  <label class="field-label" for="edit-amt-${person.id}">Contribution (Max ₱5,000)</label>
                  <div class="peso-input-wrap">
                    <span class="peso-prefix" aria-hidden="true">₱</span>
                    <input
                      type="number"
                      id="edit-amt-${person.id}"
                      class="field-input has-prefix"
                      name="amount"
                      value="${person.paid}"
                      min="0"
                      max="${MAX_CONTRIBUTION}"
                      step="any"
                      inputmode="decimal"
                      required
                    />
                  </div>
                </div>
              </div>
              <p class="form-error" data-edit-error="${person.id}" role="alert"></p>
              <div class="edit-btn-row">
                <button type="submit" class="btn-save-edit">Save Changes</button>
                <button type="button" class="btn-cancel-edit" data-cancel-edit="${person.id}">Cancel</button>
              </div>
            </form>
          `
          : "";

        const breakdownRowsHtml = EXPENSE_CATEGORIES.map((cat) => {
          const catShare = ledger ? ledger.byCategory[cat.id] || 0 : 0;
          const catItems = ledger ? ledger.itemsByCategory[cat.id] || [] : [];

          const subItemsHtml = catItems
            .map((entry) => {
              let detailText = `${formatPeso(entry.item.amount)} ÷ ${entry.splitCount}`;
              if (entry.isCustom && entry.splitCount === 1) {
                detailText = "Only you";
              } else if (entry.isCustom) {
                detailText = `${formatPeso(entry.item.amount)} ÷ ${entry.splitCount} selected`;
              }
              return `
                <li class="breakdown-row breakdown-subitem">
                  <span class="breakdown-row-label">↳ ${escapeHtml(entry.item.name)} (${detailText})</span>
                  <span class="breakdown-row-amt">-${formatPeso(entry.share)}</span>
                </li>
              `;
            })
            .join("");

          return `
            <li class="breakdown-row">
              <span class="breakdown-row-label">${cat.name}${catItems.length ? ` (${catItems.length})` : ""}</span>
              <span class="breakdown-row-amt">${catShare > 0 ? "-" : ""}${formatPeso(catShare)}</span>
            </li>
            ${subItemsHtml}
          `;
        }).join("");

        const deductedSubLabel = totals.hasAnyCustomSplit
          ? "Based on assigned items"
          : `Equal split (÷ ${totals.participantCount})`;

        return `
          <article class="contributor-card" data-contrib-id="${person.id}">
            <div class="contrib-top">
              <div class="contrib-person">
                <span class="contrib-avatar" style="background:${avatar.bg};color:${avatar.fg};" aria-hidden="true">
                  ${escapeHtml(getInitials(person.name))}
                </span>
                <div class="contrib-name-wrap">
                  <span class="contrib-name">${escapeHtml(person.name)}</span>
                  <span class="contrib-pct">${pct}% of ₱5,000</span>
                </div>
              </div>
              ${contribActionsHtml}
            </div>

            ${editPanelHtml}

            <div class="contrib-progress-wrap">
              <div class="contrib-progress-meta">
                <span class="contrib-paid-inline">${formatPeso(person.paid)}</span>
                <span class="contrib-cap-rem">${capLabel}</span>
              </div>
              <div class="progress-track" role="progressbar" aria-label="${escapeHtml(person.name)} contribution progress" aria-valuenow="${person.paid}" aria-valuemin="0" aria-valuemax="${MAX_CONTRIBUTION}">
                <div class="progress-fill" style="width:${pct}%"></div>
              </div>
            </div>

            <div class="contrib-net-strip">
              <div class="net-cell">
                <span class="net-cell-label">Deducted Share</span>
                <span class="net-cell-val val-deducted">${deducted > 0 ? "-" : ""}${formatPeso(deducted)}</span>
                <span class="net-status-tag" style="color:var(--text-muted);">${deductedSubLabel}</span>
              </div>
              <div class="net-cell">
                <span class="net-cell-label">Net Balance</span>
                <span class="net-cell-val ${netClass}">${formatPeso(net, true)}</span>
                <span class="net-status-tag ${netClass}">${netStatusText}</span>
              </div>
            </div>

            <div class="breakdown-box ${isBreakdownOpen ? "is-open" : ""}" data-breakdown-box="${person.id}">
              <button
                type="button"
                class="breakdown-toggle"
                data-toggle-breakdown="${person.id}"
                aria-expanded="${String(isBreakdownOpen)}"
              >
                <span>Expense Deduction Breakdown</span>
                <svg class="breakdown-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              <div class="breakdown-table-wrap">
                <ul class="breakdown-list">
                  <li class="breakdown-row" style="font-weight:700;color:var(--teal-900);">
                    <span class="breakdown-row-label">Contribution Paid</span>
                    <span class="breakdown-row-amt">${formatPeso(person.paid, true)}</span>
                  </li>
                  ${breakdownRowsHtml}
                  <li class="breakdown-row breakdown-row-total">
                    <span>Total Expenses Deducted</span>
                    <span class="breakdown-row-amt">${deducted > 0 ? "-" : ""}${formatPeso(deducted)}</span>
                  </li>
                  <li class="breakdown-row breakdown-row-net ${netRowClass}">
                    <span>${netStatusText}</span>
                    <span class="breakdown-row-amt">${formatPeso(net, true)}</span>
                  </li>
                </ul>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    bindContributorCardEvents(listEl);
  }

  function bindContributorCardEvents(listEl) {
    listEl.querySelectorAll("[data-toggle-breakdown]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-breakdown");
        const box = listEl.querySelector(`[data-breakdown-box="${id}"]`);
        if (!box) return;
        const willOpen = !box.classList.contains("is-open");
        box.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) openBreakdowns.add(id);
        else openBreakdowns.delete(id);
        syncToggleAllButtonLabel();
      });
    });

    if (!isAdmin) return;

    listEl.querySelectorAll("[data-edit-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-edit-btn");
        editingContributorId = editingContributorId === id ? null : id;
        updateComputedViews();
      });
    });

    listEl.querySelectorAll("[data-cancel-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingContributorId = null;
        updateComputedViews();
      });
    });

    listEl.querySelectorAll("[data-edit-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = form.getAttribute("data-edit-form");
        const nameInput = form.querySelector("input[name='name']");
        const amtInput = form.querySelector("input[name='amount']");
        const errorEl = form.querySelector(`[data-edit-error="${id}"]`);

        const name = nameInput.value.trim();
        const rawAmt = amtInput.value.trim();
        const amt = Number(rawAmt);

        if (!name) {
          if (errorEl) errorEl.textContent = "Please enter a participant name.";
          return;
        }
        if (rawAmt === "" || !Number.isFinite(amt) || amt < 0) {
          if (errorEl)
            errorEl.textContent = "Please enter a valid contribution amount (₱0 – ₱5,000).";
          return;
        }
        if (amt > MAX_CONTRIBUTION) {
          if (errorEl) errorEl.textContent = "Maximum contribution is ₱5,000 per head.";
          return;
        }

        const cleanAmt = Math.round(amt * 100) / 100;
        editingContributorId = null;

        if (backendMode === "cloud") {
          const ok = await mutateCloud(
            "update_contributor",
            { id, name, paid: cleanAmt },
            {
              onError: (msg) => {
                if (errorEl) errorEl.textContent = msg;
              },
            }
          );
          if (ok) showToast(`Updated ${name} (${formatPeso(cleanAmt)})`);
          return;
        }

        const person = state.contributors.find((c) => c.id === id);
        if (person) {
          person.name = name;
          person.paid = cleanAmt;
        }
        saveState();
        updateComputedViews();
        showToast(`Updated ${name} (${formatPeso(cleanAmt)})`);
      });
    });

    listEl.querySelectorAll("[data-remove-btn]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-remove-btn");
        const person = state.contributors.find((c) => c.id === id);
        if (!person) return;

        openBreakdowns.delete(id);
        if (editingContributorId === id) editingContributorId = null;

        if (backendMode === "cloud") {
          const ok = await mutateCloud("delete_contributor", { id });
          if (ok) showToast(`Removed ${person.name} from participants.`);
          return;
        }

        state.contributors = state.contributors.filter((c) => c.id !== id);
        EXPENSE_CATEGORIES.forEach((cat) => {
          addDraftSplit[cat.id].selectedIds.delete(id);
          (state.expenses[cat.id] || []).forEach((item) => {
            if (Array.isArray(item.participantIds)) {
              item.participantIds = item.participantIds.filter((pid) => pid !== id);
            }
          });
        });
        saveState();
        updateComputedViews();
        showToast(`Removed ${person.name} from participants.`);
      });
    });
  }

  function syncToggleAllButtonLabel() {
    const btn = document.getElementById("toggleAllBreakdownsBtn");
    if (!btn) return;
    const anyOpen = state.contributors.some((c) => openBreakdowns.has(c.id));
    allBreakdownsOpen = anyOpen;
    btn.textContent = anyOpen ? "Hide Breakdowns" : "Show All Breakdowns";
  }

  // =========================================================================
  // 3. Add Contributor Form & Global Controls
  // =========================================================================

  function bindAddContributorForm() {
    const form = document.getElementById("add-contributor-form");
    const nameInput = document.getElementById("new-contrib-name");
    const amountInput = document.getElementById("new-contrib-amount");
    const errorEl = document.getElementById("add-form-error");
    if (!form || !nameInput || !amountInput) return;

    amountInput.addEventListener("input", () => {
      const val = Number(amountInput.value);
      if (Number.isFinite(val) && val > MAX_CONTRIBUTION) {
        if (errorEl) errorEl.textContent = "Maximum contribution is ₱5,000 per head.";
      } else if (errorEl && errorEl.textContent.includes("5,000")) {
        errorEl.textContent = "";
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isAdmin) {
        openAdminModal("Admin login required to add contributors.");
        return;
      }

      const name = nameInput.value.trim();
      const rawAmt = amountInput.value.trim();
      const amt = rawAmt === "" ? 0 : Number(rawAmt);

      if (!name) {
        if (errorEl) errorEl.textContent = "Please enter the participant's name.";
        nameInput.focus();
        return;
      }

      if (!Number.isFinite(amt) || amt < 0) {
        if (errorEl) errorEl.textContent = "Contribution cannot be negative.";
        amountInput.focus();
        return;
      }

      if (amt > MAX_CONTRIBUTION) {
        if (errorEl) errorEl.textContent = "Maximum contribution is ₱5,000 per head.";
        amountInput.focus();
        return;
      }

      if (errorEl) errorEl.textContent = "";
      const cleanAmt = Math.round(amt * 100) / 100;

      if (backendMode === "cloud") {
        const ok = await mutateCloud(
          "add_contributor",
          { name, paid: cleanAmt },
          {
            onError: (msg) => {
              if (errorEl) errorEl.textContent = msg;
            },
          }
        );
        if (ok) {
          nameInput.value = "";
          amountInput.value = "";
          showToast(`Added ${name} (${formatPeso(cleanAmt)}) — synced live!`);
        }
        return;
      }

      const newId = `c_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      state.contributors.push({ id: newId, name, paid: cleanAmt });
      openBreakdowns.add(newId);

      nameInput.value = "";
      amountInput.value = "";
      saveState();
      updateComputedViews();
      syncToggleAllButtonLabel();
      showToast(`Added ${name} (${formatPeso(cleanAmt)}) — expenses auto-recalculated!`);
    });
  }

  function bindGlobalControls() {
    const toggleExpensesBtn = document.getElementById("toggleExpensesBtn");
    const expensesGrid = document.getElementById("expenses-grid");
    if (toggleExpensesBtn && expensesGrid) {
      toggleExpensesBtn.addEventListener("click", () => {
        expensesSectionHidden = !expensesSectionHidden;
        expensesGrid.classList.toggle("is-hidden", expensesSectionHidden);
        toggleExpensesBtn.textContent = expensesSectionHidden
          ? "Show Expenses"
          : "Hide Expenses";
        toggleExpensesBtn.setAttribute("aria-expanded", String(!expensesSectionHidden));
      });
    }

    const toggleAllBtn = document.getElementById("toggleAllBreakdownsBtn");
    if (toggleAllBtn) {
      toggleAllBtn.addEventListener("click", () => {
        const anyOpen = state.contributors.some((c) => openBreakdowns.has(c.id));
        if (anyOpen) {
          openBreakdowns.clear();
          allBreakdownsOpen = false;
        } else {
          state.contributors.forEach((c) => openBreakdowns.add(c.id));
          allBreakdownsOpen = true;
        }
        updateComputedViews();
        syncToggleAllButtonLabel();
      });
    }

    const clearExpensesBtn = document.getElementById("clearExpensesBtn");
    if (clearExpensesBtn) {
      clearExpensesBtn.addEventListener("click", async () => {
        if (!isAdmin) return;
        editingExpenseItem = null;
        EXPENSE_CATEGORIES.forEach((cat) => {
          addDraftSplit[cat.id] = { mode: "all", selectedIds: new Set() };
        });

        if (backendMode === "cloud") {
          const ok = await mutateCloud("clear_expenses", {});
          if (ok) showToast("All shared expense items cleared.");
          return;
        }

        EXPENSE_CATEGORIES.forEach((cat) => {
          state.expenses[cat.id] = [];
        });
        saveState();
        updateComputedViews();
        showToast("All shared expense items cleared.");
      });
    }

    const resetDefaultsBtn = document.getElementById("resetDefaultsBtn");
    if (resetDefaultsBtn) {
      resetDefaultsBtn.addEventListener("click", async () => {
        if (!isAdmin) return;
        editingContributorId = null;
        editingExpenseItem = null;
        EXPENSE_CATEGORIES.forEach((cat) => {
          addDraftSplit[cat.id] = { mode: "all", selectedIds: new Set() };
        });

        if (backendMode === "cloud") {
          openBreakdowns.clear();
          allBreakdownsOpen = true;
          const ok = await mutateCloud("reset_defaults", {});
          if (ok) showToast("Restored default contributors and cleared expenses.");
          return;
        }

        state = createDefaultState();
        openBreakdowns.clear();
        allBreakdownsOpen = true;
        syncOpenBreakdowns();
        saveState();
        updateComputedViews();
        syncToggleAllButtonLabel();
        showToast("Restored default contributors and cleared expenses.");
      });
    }
  }

  // =========================================================================
  // 4. Dynamic Copy Summary & Breakdown
  // =========================================================================

  function buildShareAnnouncement() {
    const totals = computeTotals();
    const hasExpenses = totals.totalExpenses > 0;

    const expenseLines = EXPENSE_CATEGORIES.map((cat) => {
      const items = state.expenses[cat.id] || [];
      const catTotal = totals.categoryTotals[cat.id] || 0;
      if (!hasExpenses) {
        return `* ${cat.name} – ${cat.desc}`;
      }
      const header = `* ${cat.name} – ${formatPeso(catTotal)}`;
      if (!items.length) return header;
      const subLines = items
        .map((it) => {
          const assigned = getItemAssignedContributors(it);
          const splitInfo = describeItemSplit(it, assigned);
          return `   - ${it.name}: ${formatPeso(it.amount)} (${splitInfo.label})`;
        })
        .join("\n");
      return `${header}\n${subLines}`;
    }).join("\n");

    const contributorLines = state.contributors
      .map((c) => {
        if (!hasExpenses) {
          return `${c.name} - ${formatPeso(c.paid)}`;
        }
        const deducted = totals.perContributor[c.id]?.totalDeducted || 0;
        const net = Math.round((c.paid - deducted) * 100) / 100;
        const status =
          net > 0.005
            ? `Excess/Refund: ${formatPeso(net, true)}`
            : net < -0.005
            ? `Balance Due: ${formatPeso(Math.abs(net))}`
            : "Settled";
        return `${c.name} - Paid: ${formatPeso(c.paid)} | Deducted: -${formatPeso(deducted)} | ${status}`;
      })
      .join("\n");

    const expenseSummaryBlock = hasExpenses
      ? `\nEXPENSE SUMMARY (${totals.participantCount} participants):\nTotal Collected: ${formatPeso(totals.totalCollected)}\nTotal Expenses: ${formatPeso(totals.totalExpenses)}\n${totals.poolNet >= 0 ? "Remaining Group Pool" : "Group Shortfall"}: ${formatPeso(totals.poolNet)}\n`
      : "";

    return `TITANS CAMIGUIN '26!

DATE: DECEMBER 12–14, 2026 (SATURDAY–MONDAY)

To make everything clear for everyone, here are the expenses included in our ₱5,000 contribution:

WHAT'S INCLUDED IN THE ₱5,000?
${expenseLines}
${expenseSummaryBlock}
Here is the current contribution update:
${contributorLines}

IMPORTANT REMINDERS:
- If there is any excess money left after settling all expenses, we will divide it equally and refund it to everyone. Don't worry, we will be transparent with all expenses.
- Please bring your own extra allowance for personal expenses and emergency purposes, just in case the ₱5,000 contribution is not enough or unexpected expenses come up along the way.
- Please note that only breakfast and dinner are included in the food budget, since we won't be able to cook lunch. Be sure to prepare extra money for lunch and other personal cravings.`;
  }

  let toastTimeout;
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    toast.setAttribute("aria-hidden", "false");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
      toast.setAttribute("aria-hidden", "true");
    }, 2800);
  }

  async function copyAnnouncement() {
    const text = buildShareAnnouncement();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      showToast("Updated summary & itemized breakdown copied!");
    } catch {
      showToast("Couldn't copy automatically — please copy manually.");
    }
  }

  function bindCopyButtons() {
    const btn = document.getElementById("copyHeaderBtn");
    if (btn) btn.addEventListener("click", copyAnnouncement);
  }

  // =========================================================================
  // 5. Countdown Timer & Reveal Observer
  // =========================================================================

  function startCountdown() {
    const daysEl = document.getElementById("cd-days");
    const hoursEl = document.getElementById("cd-hours");
    const minsEl = document.getElementById("cd-mins");
    const secsEl = document.getElementById("cd-secs");
    const labelEl = document.getElementById("countdown-label");
    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    function pad(n) {
      return String(n).padStart(2, "0");
    }

    function update() {
      const now = new Date();
      const diff = TRIP_START.getTime() - now.getTime();

      if (diff <= 0) {
        if (labelEl) {
          labelEl.textContent =
            now <= TRIP_END ? "Trip Is Happening Now!" : "Camiguin Trip Completed";
        }
        daysEl.textContent = "00";
        hoursEl.textContent = "00";
        minsEl.textContent = "00";
        secsEl.textContent = "00";
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;

      daysEl.textContent = pad(days);
      hoursEl.textContent = pad(hours);
      minsEl.textContent = pad(mins);
      secsEl.textContent = pad(secs);
    }

    update();
    setInterval(update, 1000);
  }

  function initReveal() {
    const elements = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );

    elements.forEach((el) => observer.observe(el));
  }

  // Initialize everything (starts in Viewer Mode by default)
  syncOpenBreakdowns();
  applyAdminModeUI(false);
  syncToggleAllButtonLabel();
  bindAdminAuthEvents();
  bindAddContributorForm();
  bindGlobalControls();
  bindCopyButtons();
  startCountdown();
  initReveal();
  initCloudSync();
})();
