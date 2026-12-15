// My Teams page: every team the logged-in user belongs to, with leave / delete actions.
document.addEventListener("DOMContentLoaded", async () => {
  const stack = document.getElementById("teams-stack");
  await HB.ready;

  function memberPill(member) {
    const pill = HB.el("div", "member-pill");
    const img = HB.el("img");
    img.src = HB.avatarFor(member);
    img.alt = member.name;
    const info = HB.el("div");
    info.append(HB.el("strong", "", member.name), HB.el("span", "", member.isOwner ? `Lead${member.role ? " • " + member.role : ""}` : member.role || "Member"));
    pill.append(img, info);
    return pill;
  }

  function emptySlot(roleLabel) {
    const pill = HB.el("div", "member-pill empty-slot");
    const info = HB.el("div");
    info.append(HB.el("strong", "", "Open Slot"), HB.el("span", "", roleLabel));
    pill.append(HB.el("span", "add-icon", "+"), info);
    return pill;
  }

  async function removeTeam(team) {
    const message = team.isOwner ? `Delete "${team.name}" for everyone?` : `Leave "${team.name}"?`;
    if (!confirm(message)) return;
    try {
      await HB.api(team.isOwner ? `/api/teams/${team.id}` : `/api/teams/${team.id}/leave`, { method: team.isOwner ? "DELETE" : "POST" });
      load();
    } catch (err) {
      alert(err.message);
    }
  }

  function buildCard(team) {
    const card = HB.el("article", "team-card");

    const titleRow = HB.el("div", "team-title-row");
    titleRow.append(HB.el("h2", "", team.name), team.isFull ? HB.el("span", "badge-active", "Full Squad") : HB.el("span", "badge-forming", "Forming"));

    const target = HB.el("p", "target-event");
    target.append("Targeting: ", HB.el("strong", "", team.hackathon ? team.hackathon.title : "Open project"), ` • ${team.pitch}`);

    const left = HB.el("div");
    left.append(titleRow, target);

    const links = HB.el("div", "repo-links");
    if (team.repoUrl && /^https?:\/\//.test(team.repoUrl)) {
      const repo = HB.el("a", "repo-btn", "GitHub Repo ↗");
      repo.href = team.repoUrl;
      repo.target = "_blank";
      repo.rel = "noopener noreferrer";
      links.append(repo);
    }
    if (team.discordUrl) links.append(HB.el("span", "chat-link", `Chat: ${team.discordUrl}`));
    const action = HB.el("button", "repo-btn danger-btn", team.isOwner ? "Delete team" : "Leave team");
    action.type = "button";
    action.addEventListener("click", () => removeTeam(team));
    links.append(action);

    const top = HB.el("div", "team-card-top");
    top.append(left, links);

    const grid = HB.el("div", "member-grid");
    team.members.forEach((m) => grid.append(memberPill(m)));
    for (let i = 0; i < team.capacity - team.memberCount; i++) {
      grid.append(emptySlot(team.openRoles[i] || "Open to anyone"));
    }

    const roster = HB.el("div", "team-roster");
    roster.append(HB.el("span", "roster-title", `ROSTER (${team.memberCount}/${team.capacity} MEMBERS)`), grid);

    card.append(top, roster);
    return card;
  }

  function emptyState() {
    const box = HB.el("div", "empty-teams");
    const create = HB.el("a", "", "Create a team");
    create.href = "/create_team";
    const explore = HB.el("a", "", "join an open one");
    explore.href = "/explore#teams";
    box.append(HB.el("p", "", "You are not in any team yet."), create, " or ", explore, ".");
    return box;
  }

  async function load() {
    try {
      const { teams } = await HB.api("/api/teams/mine");
      stack.replaceChildren(...(teams.length ? teams.map(buildCard) : [emptyState()]));
    } catch (err) {
      stack.replaceChildren(HB.el("p", "empty-teams", err.message));
    }
  }

  load();
});