const { cfg, demo, open } = require("../../service");
const { nav: n, features: f } = cfg;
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
if (f.events && cfg.events.length)
  stories.push({
    id: "featured-event",
    key: cfg.events[0].id,
    title: cfg.events[0].name,
    tag: n.events,
    view: "event",
    image: "training",
  });
const shortcuts = [
  ["about", n.about],
  ["apply", n.apply],
  ["news", n.news],
  ["me", n.me],
]
  .filter(([id]) => id === "me" || f[id])
  .map(([id, title]) => ({ id, title }));
Page({
  data: { cfg, demo, stories, shortcuts, slide: 0 },
  open,
  slideChange(e) {
    this.setData({ slide: e.detail.current });
  },
});
