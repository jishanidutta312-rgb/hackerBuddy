// Explore page: teams with open slots (public) and developers (login required).
document.addEventListener("DOMContentLoaded", async () => {
  const teamGrid = document.getElementById("team-grid");
  const developerGrid = document.getElementById("developer-grid");
  const searchInput = document.querySelector(".search-box input");
  const banner = document.getElementById("filter-banner");
  const hackathonSlug = new URLSearchParams(window.location.search).get("hackathon") || "";

  await HB.ready;

  const note = (text) => HB.el("p", "empty-note", text);

  // ---------- teams ----------
  function buildTeamCard(team) {
    const card = HB.el("div", "card-box");

    const head = HB.el("div", "card-head");
    head.append(
      HB.el("span", "badge purple-bg", `${team.memberCount}/${team.capacity} Members`),
      HB.el("span", "college", team.hackathon ? team.hackathon.title : "Open project")
    );

    const seeking = team.openRoles.length ? team.openRoles.join(", ") : "Anyone";
    const error = HB.el("p", "card-error");
    const button = HB.el("button", "action-btn", "Join Team");
    button.type = "button";

    if (team.isMember) {
      button.textContent = team.isOwner ? "Your team" : "You're in this team";
      button.disabled = true;
    } else if (!HB.user) {
      button.textContent = "Log in to join";
      button.addEventListener("click", () => (window.location.href = "/login"));
    } else {
      button.addEventListener("click", async () => {
        button.disabled = true;
        error.textContent = "";
        try {
          const { team: updated } = await HB.api(`/api/teams/${team.id}/join`, { method: "POST" });
          head.firstChild.textContent = `${updated.memberCount}/${updated.capacity} Members`;
          button.textContent = "Joined ✓";
        } catch (err) {
          error.textContent = err.message;
          button.disabled = err.status === 409; // already in / full: nothing more to try
          if (err.status !== 409) button.disabled = false;
        }
      });
    }

    card.append(
      head,
      HB.el("h3", "", team.name),
      HB.el("p", "role", `Seeking: ${seeking}`),
      HB.el("p", "info", `Project: ${team.pitch}`),
      button,
      error
    );

    HB.attachSaveButton(card, {
      id: `team-${team.id}`,
      type: "team",
      title: team.name,
      subtitle: `Seeking: ${seeking}`,
      meta: [team.hackathon && team.hackathon.title, team.pitch].filter(Boolean).join(" • "),
      url: "/explore#teams",
    });
    return card;
  }

  async function loadTeams(q) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (hackathonSlug) params.set("hackathon", hackathonSlug);
    try {
      const { teams } = await HB.api(`/api/teams?${params}`);
      teamGrid.replaceChildren(...(teams.length ? teams.map(buildTeamCard) : [note("No teams with open slots found. Be the first to create one!")]));
    } catch (err) {
      teamGrid.replaceChildren(note(err.message));
    }
  }

  // ---------- developers ----------
  function buildDeveloperCard(user) {
    const card = HB.el("div", "card-box");
    const head = HB.el("div", "card-head");
    head.append(HB.el("span", "badge green", "Available"), HB.el("span", "college", user.college || "Independent"));

    const skills = user.skills.length ? `Skills: ${user.skills.join(", ")}` : "No skills listed yet";
    card.append(head, HB.el("h3", "", user.name), HB.el("p", "role", user.role || "Hacker"), HB.el("p", "info", skills));

    HB.attachSaveButton(card, {
      id: `developer-${user.id}`,
      type: "developer",
      title: user.name,
      subtitle: user.role || "Hacker",
      meta: [user.college, skills].filter(Boolean).join(" • "),
      url: "/explore#developers",
    });
    return card;
  }

  async function loadDevelopers(q) {
    if (!HB.user) {
      const box = HB.el("p", "empty-note");
      const link = HB.el("a", "", "Log in");
      link.href = "/login";
      box.append(link, " or sign up to browse developers and find teammates.");
      developerGrid.replaceChildren(box);
      return;
    }
    try {
      const { users } = await HB.api(`/api/users?${new URLSearchParams(q ? { q } : {})}`);
      developerGrid.replaceChildren(...(users.length ? users.map(buildDeveloperCard) : [note("No developers match your search yet.")]));
    } catch (err) {
      developerGrid.replaceChildren(note(err.message));
    }
  }

  // ---------- hackathon filter banner (?hackathon=slug) ----------
  async function showBanner() {
    if (!hackathonSlug) return;
    let title = hackathonSlug;
    try {
      const { hackathons } = await HB.api("/api/hackathons");
      title = (hackathons.find((h) => h.slug === hackathonSlug) || { title }).title;
    } catch {
      /* fall back to the slug */
    }
    const clear = HB.el("a", "", "Show all teams");
    clear.href = "/explore#teams";
    banner.append(`Showing teams for ${title} · `, clear);
    banner.hidden = false;
  }

  // ---------- search ----------
  let timer;
  searchInput?.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = searchInput.value.trim();
      loadTeams(q);
      loadDevelopers(q);
    }, 300);
  });

  showBanner();
  loadTeams("");
  loadDevelopers("");
});