// HB.attachSaveButton(card, item): adds a bookmark button to a hackathon / developer / team card.
// Requires common.js, and HB.ready must have resolved so the saved state is known.
(function () {
  function paint(button, saved) {
    button.classList.toggle("saved", saved);
    button.textContent = saved ? "🔖" : "🏷️";
    button.title = saved ? "Remove from Saved" : "Save for later";
    button.setAttribute("aria-pressed", String(saved));
  }

  HB.attachSaveButton = function (card, item) {
    // Keep the header's two-column layout: group the right-hand label with the button.
    const header = card.querySelector(".event-top, .card-head");
    const label = header && header.lastElementChild;
    if (!label) return;

    const button = HB.el("button", "save-btn");
    button.type = "button";
    paint(button, HB.isSaved(item.id));
    button.addEventListener("click", () => {
      if (!HB.user) {
        window.location.href = "/login"; // saving needs an account
        return;
      }
      paint(button, HB.toggleSaved(item));
    });

    const group = HB.el("div", "card-head-right");
    header.appendChild(group);
    group.append(label, button);
  };
})();