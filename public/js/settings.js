// Drawer and avatar handling live in common.js.
document.addEventListener("DOMContentLoaded", () => {
  const forms = ["account-form", "matching-form"].map((id) => document.getElementById(id));

  forms.forEach((form) => {
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const btn = form.querySelector(".save-settings-btn");
      const originalText = btn.textContent;

      btn.textContent = "Saved ✓";
      btn.style.background = "#2ecc71";
      setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = "blueviolet";
      }, 1600);
    });
  });
});