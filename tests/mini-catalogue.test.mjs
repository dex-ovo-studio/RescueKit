import test from "node:test";
import assert from "node:assert/strict";
import { session } from "./mini-runtime.mjs";

const events = Array.from({ length: 36 }, (_, n) => ({
  id: "hike-" + n,
  name: "周末协作 " + (n + 1),
  month: n < 20 ? "01" : "02",
  day: String((n % 20) + 1).padStart(2, "0"),
  time: "10:00",
  place: n % 2 ? "West · 社区课堂" : "East · 自然中心",
  detail: n === 35 ? "请携带水壶" : "集合后讲解",
  status: "开放",
}));
const news = events.map((e) => ({
  id: e.id,
  title: e.name,
  date: "2027-" + e.month + "-" + e.day,
  detail: e.detail,
}));
const feed = {
  features: { events: true, news: true, apply: true },
  events,
  news,
};
const query = (value) => ({ detail: { value } });

test("home previews three activities in order and does not bind whole feed bodies", () => {
  const { load, nav } = session(feed);
  const home = load("home");
  assert.deepEqual(
    Array.from(home.data.events, (row) => row.id),
    events.slice(0, 3).map((row) => row.id),
  );
  assert.equal(home.data.featured.id, news[0].id);
  assert.equal(JSON.stringify(home.data).includes("请携带水壶"), false);
  home.open({ currentTarget: { dataset: { view: "event" } } });
  assert.deepEqual(nav, ["/pages/detail/index?view=event&id="]);
});

test("a long feed keeps every original id reachable, including after filtering, detail and reset", () => {
  const { load, nav, storage } = session(feed);
  for (const [view, field] of [
    ["event", "events"],
    ["news", "items"],
  ]) {
    const list = load("detail", { view, id: "" });
    assert.equal(list.data.total, 36);
    assert.equal(list.data[field].length, 10);
    list.next();
    list.next();
    list.next();
    list.next();
    assert.equal(list.data.more, false);
    assert.deepEqual(
      Array.from(list.data[field], (row) => row.id),
      events.map((row) => row.id),
    );
    const search = view === "news" ? "2027-02 水壶" : "  wESt   水壶  ";
    list.search(query(search));
    assert.equal(list.data.total, 1);
    const target = list.data[field][0].id;
    assert.equal(target, "hike-35");
    list.open({ currentTarget: { dataset: { view, key: target } } });
    assert.equal(
      nav.at(-1),
      "/pages/detail/index?view=" + view + "&id=hike-35",
    );
    assert.equal(
      load("detail", { view, id: target }).data.description,
      "请携带水壶",
    );
    assert.equal(list.data.query, search);
    list.search(query(".*[no match]"));
    assert.equal(list.data.total, 0);
    assert.equal(list.data.hasRecords, true);
    list.reset();
    assert.equal(list.data[field].length, 10);
    assert.equal(list.data.query, "");
    assert.equal(storage.size, 0);
  }
});

test("a full month and day cannot match digits inside another event date", () => {
  const { load, nav, storage } = session({
    ...feed,
    events: ["01", "02", "11", "12"].flatMap((month) =>
      ["02", "20"].map((day) => ({
        ...events[1],
        id: "day-" + month + "-" + day,
        month,
        day,
      })),
    ),
  });
  const list = load("detail", { view: "event" });
  for (const month of [1, 2, 11, 12]) {
    const mm = String(month).padStart(2, "0");
    for (const term of [
      month + "月2日",
      mm + "月02日",
      month + "/2",
      mm + "-02",
      month + "-2",
      mm + "/02",
    ]) {
      list.search(query(term + " West"));
      assert.equal(list.data.total, 1, term);
      assert.equal(list.data.events[0].id, "day-" + mm + "-02", term);
    }
  }
  list.search(query("11月2日 East"));
  assert.equal(list.data.total, 0);
  list.reset();
  assert.equal(list.data.total, 8);
  assert.equal(nav.length + storage.size, 0);
});

test("date and subject terms can be combined without changing order", () => {
  const { load } = session(feed);
  const list = load("detail", { view: "event" });
  for (const term of ["1月2日", "01月02日", "01-02", "01/02"]) {
    list.search(query(term + " 课堂"));
    assert.equal(list.data.total, 1, term);
    assert.equal(list.data.events[0].id, "hike-1");
  }
  list.search(query("课堂"));
  assert.equal(list.data.total, 18);
  assert.equal(list.data.more, true);
  list.next();
  assert.equal(list.data.events.length, 18);
  list.search(query("自然中心"));
  assert.equal(list.data.events.length, 10);
  assert.equal(list.data.events[0].id, events[0].id);
  list.search(query("x".repeat(100)));
  assert.equal(list.data.query.length, 64);
});

test("disabled, empty and missing feeds cannot expose an unavailable detail", () => {
  for (const view of ["event", "news"]) {
    for (const cfg of [
      { ...feed, features: {} },
      { ...feed, events: [], news: [] },
    ]) {
      const { load } = session(cfg);
      const list = load("detail", { view });
      assert.equal(list.data.available, !!cfg.features.news);
      list.search(query("课堂"));
      list.next();
      list.reset();
      assert.equal(list.data.total, 0);
      assert.equal(list.data.hasRecords, false);
    }
    const missing = session(feed).load("detail", { view, id: "gone" });
    assert.equal(missing.data.available, false);
    assert.equal(missing.data.missing, view);
    assert.equal(missing.data.items.length + missing.data.events.length, 0);
    const disabled = session({ ...feed, features: {} }).load("detail", {
      view,
      id: "gone",
    });
    assert.equal(disabled.data.title, "栏目未开放");
    assert.equal(disabled.data.missing, "");
  }
});
