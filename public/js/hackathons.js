// Hackathons page: loads events from the API and applies the filter pills.
document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("hackathon-grid");
  const pills = document.querySelectorAll(".filter-pill");

  const MODE_LABEL = { online: "Online", hybrid: "Hybrid", "in-person": "In-Person" };
  const STATUS_LABEL = { live: "Live Now", upcoming: "Upcoming", ended: "Ended" };
  const FILTERS = {
    all: () => true,
    offline: (h) => h.mode !== "online",
    online: (h) => h.mode === "online",
    beginner: (h) => h.beginnerFriendly,
  };

  await HB.ready;

  function buildCard(h) {
    const card = HB.el("div", "event-card");

    const top = HB.el("div", "event-top");
    top.append(
      HB.el("span", `status-badge ${h.status}`, STATUS_LABEL[h.status]),
      HB.el("span", "event-location", `📍 ${[MODE_LABEL[h.mode], h.location].filter(Boolean).join(" • ")}`)
    );

    const tags = HB.el("div", "event-tags");
    h.tags.forEach((tag) => tags.append(HB.el("span", "", tag)));

    const prize = HB.el("div", "prize-info");
    prize.append(HB.el("span", "prize-label", "Total Prizes"), HB.el("strong", "", h.prize || "—"));

    const link = HB.el("a");
    link.href = `/explore?hackathon=${encodeURIComponent(h.slug)}#teams`;
    link.append(HB.el("button", "event-btn", "Find Team"));

    const footer = HB.el("div", "event-footer");
    footer.append(prize, link);

    card.append(
      top,
      HB.el("h2", "", h.title),
      HB.el("p", "event-dates", `🗓️ ${HB.formatDateRange(h.startDate, h.endDate)}`),
      HB.el("p", "event-details", h.description),
      tags,
      footer
    );

    HB.attachSaveButton(card, {
      id: `hackathon-${h.slug}`,
      type: "hackathon",
      title: h.title,
      subtitle: HB.formatDateRange(h.startDate, h.endDate),
      meta: [MODE_LABEL[h.mode], h.location].filter(Boolean).join(" • "),
      url: "/hackathons",
    });
    return card;
  }

  let hackathons = [];

  function render(filterName) {
    const matches = hackathons.filter(FILTERS[filterName] || FILTERS.all);
    grid.replaceChildren();
    if (matches.length === 0) {
      grid.append(HB.el("p", "empty-note", "No hackathons match this filter yet."));
      return;
    }
    matches.forEach((h) => grid.append(buildCard(h)));
  }

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      pills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      render(pill.dataset.filter);
    });
  });

  try {
    hackathons = (await HB.api("/api/hackathons")).hackathons;
    render("all");
  } catch (err) {
    grid.replaceChildren(HB.el("p", "empty-note", err.message));
  }
});