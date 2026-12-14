// Dashboard: loads the profile from the API and saves edits back. Drawer, avatar and logout live in common.js.
document.addEventListener("DOMContentLoaded", async () => {
  const $ = (id) => document.getElementById(id);

  const modal = $("edit-modal");
  const form = $("edit-profile-form");
  const errorBox = $("profile-error");
  const inputs = {
    name: $("input-name"),
    role: $("input-role"),
    college: $("input-college"),
    bio: $("input-bio"),
    skills: $("input-skills"),
  };

  const EMPTY_BIO = "Click 'Edit Profile' to add your bio, role, college, and tech stack.";
  const AVATAR_SIZE = 128;

  let user = await HB.ready;
  if (!user) return; // common.js is already redirecting to /login

  function renderProfile() {
    HB.renderUserChrome(user);
    $("display-name").textContent = user.name;
    $("profile-avatar").src = HB.avatarFor(user);

    const roleCollege = $("display-role-college");
    const text = [user.role, user.college].filter(Boolean).join(" • ");
    roleCollege.textContent = text;
    roleCollege.style.display = text ? "block" : "none";

    $("display-bio").textContent = user.bio || EMPTY_BIO;

    const skillsBox = $("display-skills");
    skillsBox.replaceChildren(...user.skills.map((skill) => HB.el("span", "skill-tag", skill)));

    // Keep the edit form in sync with the saved profile.
    inputs.name.value = user.name;
    inputs.role.value = user.role;
    inputs.college.value = user.college;
    inputs.bio.value = user.bio;
    inputs.skills.value = user.skills.join(", ");
  }

  async function saveProfile(changes) {
    const { user: updated } = await HB.api("/api/me", { method: "PUT", body: changes });
    user = updated;
    HB.setUser(user);
    renderProfile();
  }

  async function loadSquadStats() {
    try {
      const { teams } = await HB.api("/api/teams/mine");
      $("stat-participations").textContent = `${teams.length} Team${teams.length === 1 ? "" : "s"} joined`;
      $("stat-squad").textContent = teams.length ? teams[0].name : "No Active Squad";
      const sub = $("stat-squad").nextElementSibling;
      if (sub) sub.textContent = teams.length ? `${teams[0].memberCount}/${teams[0].capacity} members` : "Solo";
    } catch {
      /* stats are optional: leave the defaults */
    }
  }

  // Shrinks the picked image to a small square so it stays a few KB in the database.
  function resizeToSquare(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read that file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("That file is not a valid image."));
        img.onload = () => {
          const side = Math.min(img.width, img.height);
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = AVATAR_SIZE;
          canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  renderProfile();
  loadSquadStats();

  const closeModal = () => {
    modal.classList.remove("active");
    errorBox.textContent = "";
  };
  $("open-modal-btn")?.addEventListener("click", () => modal.classList.add("active"));
  $("close-modal-btn")?.addEventListener("click", closeModal);
  $("cancel-modal-btn")?.addEventListener("click", closeModal);
  $("drawer-profile-link")?.addEventListener("click", HB.closeDrawer);

  $("avatar-input")?.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      await saveProfile({ avatar: await resizeToSquare(file) });
    } catch (err) {
      alert(err.message);
    }
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    try {
      await saveProfile({
        name: inputs.name.value,
        role: inputs.role.value,
        college: inputs.college.value,
        bio: inputs.bio.value,
        skills: inputs.skills.value.split(",").map((s) => s.trim()).filter(Boolean),
      });
      closeModal();
    } catch (err) {
      errorBox.textContent = err.message;
    }
  });
});