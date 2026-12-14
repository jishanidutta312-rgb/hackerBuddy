// Renders the Saved page from localStorage. Requires common.js.
document.addEventListener("DOMContentLoaded", async () => {
  await HB.ready;

  const SECTIONS = [
    { type: "hackathon", listId: "saved-hackathons", countId: "count-hackathons", empty: "No saved hackathons yet.", cta: ["Browse hackathons", "/hackathons"] },
    { type: "developer", listId: "saved-developers", countId: "count-developers", empty: "No saved developers yet.", cta: ["Find developers", "/explore#developers"] },
    { type: "team", listId: "saved-teams", countId: "count-teams", empty: "No saved teams yet.", cta: ["Explore teams", "/explore#teams"] },
  ];

  function buildCard(item) {
    const card = HB.el("article", "saved-card");
    card.append(HB.el("h3", "", item.title));
    if (item.subtitle) card.append(HB.el("p", "saved-subtitle", item.subtitle));
    if (item.meta) card.append(HB.el("p", "saved-meta", item.meta));

    const actions = HB.el("div", "saved-actions");
    const view = HB.el("a", "saved-view", "View");
    view.href = item.url || "/explore";
    const remove = HB.el("button", "saved-remove", "Remove");
    remove.type = "button";
    remove.addEventListener("click", () => {
      HB.removeSaved(item.id);
      render();
    });
    actions.append(view, remove);
    card.append(actions);
    return card;
  }

  function render() {
    const items = HB.getSaved();

    SECTIONS.forEach(({ type, listId, countId, empty, cta }) => {
      const list = document.getElementById(listId);
      const matches = items.filter((item) => item.type === type);
      document.getElementById(countId).textContent = matches.length;
      list.replaceChildren();

      if (matches.length === 0) {
        const box = HB.el("div", "saved-empty");
        const link = HB.el("a", "", cta[0]);
        link.href = cta[1];
        box.append(HB.el("p", "", empty), link);
        list.append(box);
        return;
      }
      matches.forEach((item) => list.append(buildCard(item)));
    });

    document.getElementById("clear-saved").hidden = items.length === 0;
  }

  document.getElementById("clear-saved").addEventListener("click", () => {
    if (confirm("Remove everything you've saved?")) {
      HB.clearSaved();
      render();
    }
  });

  render();
});