const { withDisplay, cfg, open, connected, demo } = require("../../service");
const pageSize = 10;

// Match only public material. Never send a query to the API or use it in a route.
function matches(item, words, activity) {
  if (!words.length) return true;
  const fields = activity
    ? [
        item.name,
        item.month + "月" + item.day + "日",
        item.month + "-" + item.day,
        item.month + "/" + item.day,
        Number(item.month) + "月" + Number(item.day) + "日",
        item.time,
        item.place,
        item.status,
        item.detail,
      ]
    : [item.title, item.date, item.detail];
  const text = fields.join(" ").toLowerCase();
  return words.every((word) => {
    // A complete date is a filter. Otherwise "1月2日" also matches "11月2日".
    const date =
      activity && /^(\d{1,2})(?:月(\d{1,2})日|[-/](\d{1,2}))$/.exec(word);
    if (!date) return text.includes(word);
    return (
      Number(item.month) === Number(date[1]) &&
      Number(item.day) === Number(date[2] ?? date[3])
    );
  });
}

function detail(row, activity) {
  if (!row) return null;
  if (!activity)
    return { title: row.title, meta: row.date, description: row.detail };
  return {
    title: row.name,
    meta: row.month + " 月 " + row.day + " 日　" + row.time,
    place: row.place,
    status: row.status,
    description: row.detail,
  };
}

const screen = {
  data: {
    cfg: { nav: cfg.nav, features: cfg.features },
    connected,
    demo,
    available: false,
    title: "",
    description: "",
    meta: "",
    about: false,
    list: "",
    query: "",
    items: [],
    events: [],
    total: 0,
    more: false,
    hasRecords: false,
  },
  open,
  onLoad({ view, id = "" }) {
    const activity = view === "event";
    const feed =
      (activity && cfg.features.events) ||
      (view === "news" && cfg.features.news);
    let item;
    if (feed) {
      const rows = activity ? cfg.events : cfg.news;
      if (id === "") {
        this.records = rows;
        item = {
          list: view,
          title: activity ? cfg.nav.events : cfg.nav.news,
          hasRecords: !!rows.length,
        };
      } else {
        item = detail(
          rows.find((x) => x.id === id),
          activity,
        );
      }
    } else if (view === "about" && cfg.features.about) {
      item = {
        title: cfg.name,
        meta: cfg.region,
        description: cfg.intro,
        about: true,
      };
    }
    this.setData(
      item
        ? { ...item, available: true }
        : {
            title: feed ? "未找到该内容" : "栏目未开放",
            missing: feed ? view : "",
          },
    );
    if (this.records) this.showRows("", pageSize);
    wx.setNavigationBarTitle({ title: item ? item.title : cfg.name });
  },
  showRows(query, limit) {
    if (!this.records) return;
    const activity = this.data.list === "event";
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = this.records.filter((row) => matches(row, words, activity));
    const visible = rows.slice(0, limit);
    const entries = activity
      ? { events: visible.map(({ detail, ...row }) => row) }
      : {
          items: visible.map(({ id, title, date }) => ({ id, title, date })),
        };
    this.setData({
      ...entries,
      query,
      total: rows.length,
      more: rows.length > limit,
    });
  },
  search(e) {
    const query = String(e.detail.value || "").slice(0, 64);
    this.showRows(query, pageSize);
  },
  reset() {
    this.showRows("", pageSize);
  },
  next() {
    if (!this.records || !this.data.more) return;
    this.showRows(
      this.data.query,
      this.data.items.length + this.data.events.length + pageSize,
    );
  },
};
Page(withDisplay(screen));
