// Shared helpers used by every page. Exposed as window.HB (plain script, load it first).
//  - HB.api(path, {method, body})  JSON requests to the backend
//  - HB.ready                      promise: resolves with the logged-in user, or null
//  - drawer, avatar, logout, saved items, small DOM and date helpers
(function () {
  const body = () => document.body;
  const isAuthPage = () => body().hasAttribute("data-auth-page");
  const isPrivatePage = () => body().hasAttribute("data-private");

  // ---------- API ----------
  class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  }

  async function api(path, { method = "GET", body: payload } = {}) {
    let res;
    try {
      res = await fetch(path, {
        method,
        credentials: "same-origin",
        headers: payload === undefined ? {} : { "Content-Type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
    } catch {
      throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
    }

    let data = null;
    try {
      data = await res.json();
    } catch {
      /* empty or non-JSON body */
    }
    if (!res.ok) throw new ApiError(res.status, (data && data.error) || "Something went wrong. Please try again.");
    return data;
  }

  // ---------- DOM + formatting ----------
  // textContent keeps user-provided text from ever being parsed as HTML.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDateRange(startIso, endIso) {
    const s = new Date(startIso);
    const e = new Date(endIso);
    const month = (d) => d.toLocaleString("en-US", { month: "short" });
    if (s.getFullYear() !== e.getFullYear()) {
      return `${month(s)} ${s.getDate()}, ${s.getFullYear()} – ${month(e)} ${e.getDate()}, ${e.getFullYear()}`;
    }
    if (s.getMonth() !== e.getMonth()) {
      return `${month(s)} ${s.getDate()} – ${month(e)} ${e.getDate()}, ${s.getFullYear()}`;
    }
    return s.getDate() === e.getDate()
      ? `${month(s)} ${s.getDate()}, ${s.getFullYear()}`
      : `${month(s)} ${s.getDate()} – ${e.getDate()}, ${s.getFullYear()}`;
  }

  // ---------- user ----------
  let currentUser = null;

  const avatarFor = (user) =>
    (user && user.avatar) ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent((user && user.name) || "Builder")}`;

  const handleFor = (name) => `@${(name || "builder").toLowerCase().replace(/\s+/g, "_")}`;

  // Fills the avatar/name elements that the top bar and drawer share.
  function renderUserChrome(user) {
    const name = (user && user.name) || "Builder";
    const avatar = avatarFor(user);
    const set = (id, prop, value) => {
      const node = document.getElementById(id);
      if (node) node[prop] = value;
    };
    set("nav-avatar", "src", avatar);
    set("drawer-avatar", "src", avatar);
    set("drawer-user-name", "textContent", name);
    set("drawer-user-tag", "textContent", handleFor(name));
  }

  // On public pages, swap the Login / Sign Up buttons for a Dashboard button once logged in.
  function adaptPublicNav(user) {
    const box = document.querySelector(".icons .page");
    if (!box || !user) return;
    const form = el("form");
    form.action = "/dashboard";
    form.method = "get";
    const button = el("button", "", "Dashboard");
    button.id = "sign";
    form.append(button);
    box.replaceChildren(form);
  }

  // ---------- drawer ----------
  const drawerParts = () => [document.getElementById("side-drawer"), document.getElementById("drawer-backdrop")];

  function openDrawer() {
    const [drawer, backdrop] = drawerParts();
    drawer?.classList.add("open");
    backdrop?.classList.add("active");
  }

  function closeDrawer() {
    const [drawer, backdrop] = drawerParts();
    drawer?.classList.remove("open");
    backdrop?.classList.remove("active");
  }

  function setupDrawer() {
    document.getElementById("sidebar-toggle")?.addEventListener("click", openDrawer);
    document.getElementById("drawer-close-btn")?.addEventListener("click", closeDrawer);
    document.getElementById("drawer-backdrop")?.addEventListener("click", closeDrawer);
  }

  function setupLogout() {
    document.querySelectorAll("#logout-btn, .logout-link").forEach((link) => {
      link.addEventListener("click", async (event) => {
        event.preventDefault();
        try {
          await api("/api/auth/logout", { method: "POST" });
        } catch {
          /* leave anyway: the cookie is httpOnly, the server decides */
        }
        window.location.href = "/";
      });
    });
  }

  // ---------- saved items (stored per user, in this browser) ----------
  // item: { id, type: "hackathon" | "developer" | "team", title, subtitle, meta, url }
  const savedKey = () => `hackerBuddySaved:${currentUser ? currentUser.id : "guest"}`;

  function getSaved() {
    try {
      const list = JSON.parse(localStorage.getItem(savedKey()) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  const setSaved = (items) => localStorage.setItem(savedKey(), JSON.stringify(items));
  const isSaved = (id) => getSaved().some((item) => item.id === id);

  // Returns true if the item is saved after the call, false if it was removed.
  function toggleSaved(item) {
    const items = getSaved();
    const index = items.findIndex((saved) => saved.id === item.id);
    if (index >= 0) {
      items.splice(index, 1);
      setSaved(items);
      return false;
    }
    items.push({ ...item, savedAt: new Date().toISOString() });
    setSaved(items);
    return true;
  }

  const removeSaved = (id) => setSaved(getSaved().filter((item) => item.id !== id));
  const clearSaved = () => setSaved([]);

  // ---------- start-up ----------
  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  const ready = new Promise((resolve) => {
    onReady(async () => {
      setupDrawer();
      setupLogout();

      if (isAuthPage()) return resolve(null);

      try {
        currentUser = (await api("/api/me")).user;
      } catch (err) {
        currentUser = null;
        if (err.status !== 401) console.error(err);
      }

      if (currentUser) {
        renderUserChrome(currentUser);
        adaptPublicNav(currentUser);
      } else if (isPrivatePage()) {
        window.location.href = "/login";
      }
      resolve(currentUser);
    });
  });

  window.HB = {
    api, ApiError, ready, el, formatDateRange,
    avatarFor, handleFor, renderUserChrome, openDrawer, closeDrawer,
    getSaved, isSaved, toggleSaved, removeSaved, clearSaved,
    get user() {
      return currentUser;
    },
    setUser(user) {
      currentUser = user;
      renderUserChrome(user);
    },
  };
})();