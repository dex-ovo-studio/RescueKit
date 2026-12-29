const { cfg, open, connected, demo } = require("../../service");
Page({
  data: {
    cfg,
    connected,
    demo,
    available: false,
    title: "",
    description: "",
    meta: "",
    items: [],
    about: false,
  },
  open,
  onLoad({ view, id }) {
    let item;
    if (view === "event" && cfg.features.events) {
      const row = cfg.events.find((x) => x.id === id);
      if (row)
        item = {
          title: row.name,
          meta:
            row.month +
            " 月 " +
            row.day +
            " 日 · " +
            row.time +
            " · " +
            row.place,
          description: row.detail,
        };
    }
    if (view === "about" && cfg.features.about)
      item = {
        title: cfg.name,
        meta: cfg.region,
        description: cfg.intro,
        about: true,
      };
    if (view === "news" && cfg.features.news) {
      const row = cfg.news.find((x) => x.id === id);
      item = row
        ? { title: row.title, meta: row.date, description: row.detail }
        : {
            title: cfg.nav.news,
            items: cfg.news,
            description: cfg.news.length ? "" : "暂无公告",
          };
    }
    this.setData(item ? { ...item, available: true } : { title: "栏目未开放" });
    wx.setNavigationBarTitle({ title: item ? item.title : cfg.name });
  },
});
