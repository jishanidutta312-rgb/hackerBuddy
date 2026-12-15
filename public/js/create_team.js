// Create Team page: loads upcoming hackathons into the select and posts the form.
document.addEventListener("DOMContentLoaded", async () => {
  await HB.ready;

  const form = document.getElementById("create-team-form");
  const select = document.getElementById("target-event");
  const errorBox = document.getElementById("form-error");
  const submit = document.getElementById("publish-btn");
  const MODE_LABEL = { online: "Online", hybrid: "Hybrid", "in-person": "In-Person" };

  try {
    const { hackathons } = await HB.api("/api/hackathons");
    hackathons
      .filter((h) => h.status !== "ended")
      .forEach((h) => {
        const option = HB.el("option", "", `${h.title} (${MODE_LABEL[h.mode]})`);
        option.value = h.slug;
        select.append(option);
      });
  } catch (err) {
    errorBox.textContent = err.message;
  }
  const other = HB.el("option", "", "Other / Open Source");
  other.value = "other";
  select.append(other);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    submit.disabled = true;

    const target = select.value;
    const payload = {
      name: document.getElementById("team-name").value,
      pitch: document.getElementById("project-pitch").value,
      hackathon: target === "other" ? null : target,
      capacity: Number(document.getElementById("max-members").value),
      openRoles: Array.from(form.querySelectorAll(".role-chip input")).filter((box) => box.checked).map((box) => box.value),
      repoUrl: document.getElementById("repo-url").value,
      discordUrl: document.getElementById("discord-url").value,
    };

    try {
      await HB.api("/api/teams", { method: "POST", body: payload });
      window.location.href = "/myTeam";
    } catch (err) {
      errorBox.textContent = err.message;
      submit.disabled = false;
    }
  });
});