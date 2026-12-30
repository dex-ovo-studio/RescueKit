const { withDisplay, cfg, connected, demo, open } = require("../../service");
const { nav: n, features: f } = cfg;

// Keep the display key separate from the configured route ID.
const stories = [
  {
    id: "team",
    key: "",
    title: cfg.motto,
    tag: cfg.region,
    image: "ridge",
    view: f.about ? "about" : "me",
  },
];
if (f.events && cfg.events.length) {
  const event = cfg.events[0];
  stories.push({
    id: "featured-event",
    key: event.id,
    title: event.name,
    tag: n.events,
    view: "event",
    image: "training",
  });
}

const shortcuts = [
  ["about", n.about],
  ["news", n.news],
  ["me", n.me],
]
  .filter(([id]) => id === "me" || f[id])
  .map(([id, title]) => ({ id, title }));

const screen = {
  data: {
    cfg: { name: cfg.name, english: cfg.english, nav: n, features: f },
    connected,
    demo,
    stories,
    shortcuts,
    slide: 0,
    displayContact: "",
    featured:
      f.news && cfg.news.length
        ? { id: cfg.news[0].id, title: cfg.news[0].title }
        : null,
    events: f.events
      ? cfg.events.slice(0, 3).map(({ detail, ...row }) => row)
      : [],
  },
  open,
  toggleContact() {
    if (this.away || this.moving || !f.contact || !cfg.contact) return;
    this.setData({ displayContact: this.data.displayContact ? "" : cfg.contact });
  },
  onHide() {
    if (this.data.displayContact) this.setData({ displayContact: "" });
  },
  onUnload() {
    // The view has been disposed. Do not issue a render after unloading.
    this.data.displayContact = "";
  },
  slideChange(e) {
    const slide = e.detail.current;
    if (Number.isInteger(slide) && slide >= 0 && slide < stories.length)
      this.setData({ slide });
  },
  nextStory() {
    this.setData({ slide: (this.data.slide + 1) % stories.length });
  },
};
Page(withDisplay(screen));
