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

// Keep guidance independent of matching. An article is never an emergency channel.
function searchIntent(words, hasMatches) {
  const term = words
    .join("")
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[，。！？、,!?：:·.‐–—-]/g, "");
  // Remove only named topics followed by a course format. A separate report
  // of danger anywhere else in the same query must still take precedence.
  const report = term.replace(
    /(?:防溺水|溺水预防|人员走失搜救|防走失|失温预防|防失温|心梗预防|心肺复苏|心脏骤停急救|急救)(?:急救|安全|知识)?(?:培训|讲座|课程|演练|课堂|课)/g,
    "",
  );
  const course = report !== term;
  // Ignore each administrative hotline separately so a second, urgent one wins.
  const remaining = report.replace(/(?:入队|报名|招募|咨询|办公)热线/g, "");
  if (
    /求救|救命|呼救|求助|求援|遇险|被困|报警|救护车|\bsos\b/.test(report) ||
    /昏倒|昏迷|失踪|失联|走散|走失|溺水|落水|被淹|被埋|受伤|失温|流血|出血|不省人事|失去意识|心梗|心肌梗/.test(
      report,
    ) ||
    /心(?:脏|跳)?骤停|呼吸(?:停止|困难|骤停)|没(?:有)?呼吸|掉(?:进|入|到)水里/.test(
      report,
    ) ||
    /(?:紧急|申请|需要|急需|急求|亟需|寻求|呼叫|请求)(?:救援|急救)|(?:救援队?|急救)电话/.test(
      report,
    ) ||
    /^(?:紧急|急救|救援)$/.test(report) ||
    remaining.includes("热线")
  )
    return "urgent";
  if (hasMatches) return "";
  // Check the original topic before course and application hints. The report
  // above may already have stripped the training name from a records query.
  if (/(?:志愿|服务|培训)(?:时长|记录|证明)|时长证明/.test(term))
    return "records";
  if (course && !/入队|加入|招募|申请|进度|回执|本机记录/.test(report))
    return "course";
  if (!cfg.features.apply) return "";
  if (/进度|回执|查[看询]?申请|申请查询|申请状态|审核结果|本机记录/.test(term))
    return "me";
  if (/报名|入队|加入我们|(?:申请|我要|我想|如何)加入|招募|^申请$/.test(term))
    return "apply";
  return "";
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
    intent: "",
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
    if (!this.records?.length) return;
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
      intent: searchIntent(words, rows.length > 0),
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
