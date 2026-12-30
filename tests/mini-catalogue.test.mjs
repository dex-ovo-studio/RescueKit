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
      list.search(query("入队"));
      assert.equal(list.data.intent, "");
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

test("urgent searches take priority over recruitment without contacting anyone", () => {
  for (const view of ["news", "event"]) {
    for (const apply of [true, false]) {
      const calls = [];
      const { load, nav, storage, wx } = session(
        { ...feed, features: { ...feed.features, apply, contact: true } },
        () => calls.push("request"),
      );
      wx.makePhoneCall = () => calls.push("call");
      const list = load("detail", { view });
      for (const text of [
        "求救",
        "救命",
        "热线",
        "救援热线",
        "紧急求助",
        "申请救援",
        "我被困了",
        "需要急救",
        "求援",
        "求 救！",
        "求，救",
        "紧急",
        "呼叫救援",
        "救援",
        "救护车",
        "急救电话",
        "救援队电话",
        "报名热线 救命",
        "报名热线 救援热线",
        "救援热线 报名热线",
        "入队热线、急救热线",
        "入队 报名 救命",
        "有人昏倒了 报名咨询",
        "联系活动方 有人没呼吸了",
        "心脏骤停 联系电话",
        "和家人走散了，怎么联系",
        "有人溺水了",
        "有人落水",
        "有人掉进水里了",
        "有人掉水里了",
        "有人落入水中",
        "有人落入了水中",
        "有人掉进河里了",
        "有人掉下水了",
        "有人在水里挣扎",
        "有人在河里挣扎",
        "有人快淹死了",
        "有人晕倒了",
        "报名时呼吸困难",
        "培训中有人无法呼吸",
        "有人无呼吸",
        "有人心跳骤停",
        "参加培训被困在山上",
        "训练时山洪暴发",
        "培训的时候眼前有人大出血",
        "急救培训时同事失去意识了",
        "训练时摔伤",
        "急救培训，有人受伤",
        "训练，紧急求援",
        "培训现场有人掉进河里了",
        "Ｓ－Ｏ－Ｓ！",
        "遇险 怎么查进度",
        "SOS",
        "S.O.S.",
        "please S.O.S.",
        "help me",
        "ＰＬＥＡＳＥ　ＨＥＬＰ　ＭＥ！",
        "非紧急救援咨询，有人溺水",
        "有人晕倒了，非紧急求助咨询",
        "非紧急求助咨询热线 救援热线",
        "非紧急救援咨询 需要紧急帮助",
        "防溺水安全知识 现场有人掉河里了",
      ]) {
        list.search(query(text));
        assert.equal(list.data.total, 0);
        assert.equal(list.data.intent, "urgent", text);
        assert.equal(list.data.query, text);
      }
      list.reset();
      assert.equal(list.data.intent, "");
      assert.deepEqual(calls, []);
      assert.deepEqual(nav, []);
      assert.equal(storage.size, 0);
    }
  }
});

test("routine enquiries and safety topics keep published entries and ordinary actions", () => {
  const titles = ["非紧急救援咨询", "非紧急求助咨询", "防溺水安全知识"];
  const { load, nav, storage } = session({
    ...feed,
    news: titles.map((title, i) => ({ ...news[i], title })),
    events: titles.map((name, i) => ({ ...events[i], name })),
  });
  for (const [view, field] of [
    ["news", "items"],
    ["event", "events"],
  ]) {
    const list = load("detail", { view });
    for (const [i, text] of titles.entries()) {
      list.search(query(text));
      assert.equal(list.data.intent, "", text);
      assert.equal(list.data.total, 1);
      assert.equal(list.data[field][0].id, events[i].id);
    }
    list.reset();
    assert.equal(list.data.total, titles.length);
    assert.equal(nav.length + storage.size, 0);
  }
});

test("urgent guidance survives matching stories and paging without changing results", () => {
  const { load, nav } = session({
    ...feed,
    events: events.map((e) => ({ ...e, name: "救命" })),
    news: news.map((n) => ({ ...n, title: "救命" })),
  });
  for (const [view, field] of [
    ["news", "items"],
    ["event", "events"],
  ]) {
    const list = load("detail", { view });
    list.search(query("救命"));
    assert.equal(list.data.intent, "urgent");
    assert.equal(list.data.total, events.length);
    assert.equal(list.data[field].length, 10);
    list.next();
    assert.equal(list.data.intent, "urgent");
    assert.equal(list.data[field].length, 20);
    const key = list.data[field][19].id;
    list.open({ currentTarget: { dataset: { view, key } } });
    assert.equal(
      nav.at(-1),
      "/pages/detail/index?view=" + view + "&id=hike-19",
    );
    list.search(query("水壶"));
    assert.equal(list.data.intent, "");
    assert.equal(list.data.total, 1);
  }
});

test("only unmatched service terms suggest enabled application or record actions", () => {
  for (const view of ["news", "event"]) {
    for (const apply of [true, false]) {
      for (const miniOrigin of ["", "https://example.org"]) {
        const { load, nav, storage } = session({
          ...feed,
          miniOrigin,
          features: { ...feed.features, apply },
          news: [{ ...news[0], title: "急救课报名" }],
          events: [{ ...events[0], name: "急救课报名" }],
        });
        const list = load("detail", { view });
        for (const [term, expected] of [
          ["查询进度", "me"],
          ["查 进度", "me"],
          ["报名进度", "me"],
          ["申请回执", "me"],
          ["查询申请", "me"],
          ["查申请", "me"],
          ["报名热线", "apply"],
          ["咨询热线", ""],
          ["招募热线 入队热线", "apply"],
          ["入队", "apply"],
          ["申请", "apply"],
          ["怎么报名", "apply"],
          ["加入我们", "apply"],
          ["非紧急咨询", ""],
          ["非紧急救援咨询", ""],
          ["非紧急求助咨询", ""],
          ["非紧急救援咨询热线", ""],
          ["非紧急帮助咨询", ""],
          ["非紧急援助咨询热线", ""],
          ["非紧急求助咨询，查进度", "me"],
          ["非紧急救援咨询 入队", "apply"],
          ["防溺水知识", ""],
          ["help menu", ""],
          ["isosceles", ""],
          ["报名入口", "apply"],
          ["如何报名", "apply"],
          ["我要加入", "apply"],
          ["普通词", ""],
          ["", ""],
        ]) {
          list.search(query(term));
          assert.equal(list.data.intent, apply ? expected : "", term);
        }
        for (const text of ["报名", "急救", "急救课报名"]) {
          list.search(query(text));
          assert.equal(list.data.total, 1);
          assert.equal(list.data.intent, text === "急救" ? "urgent" : "");
        }
        assert.deepEqual(nav, []);
        assert.equal(storage.size, 0);
      }
    }
  }
});

test("unmatched hours and records never suggest recruitment or course registration", () => {
  for (const view of ["news", "event"]) {
    for (const apply of [true, false]) {
      for (const miniOrigin of ["", "https://example.org"]) {
        const { load, nav, storage } = session({
          ...feed,
          miniOrigin,
          features: { ...feed.features, apply },
        });
        const list = load("detail", { view });
        for (const text of [
          "志愿服务时长申请进度",
          "志愿服务时长申请查询",
          "培训记录审核结果",
          "防溺水培训记录查询",
          "急救培训时长",
          "志愿服务时长",
          "培训时长",
          "志愿服务记录",
          "时长证明",
          "培训记录",
          "查看服务时长",
          "培训记录查询",
          "志愿服务时长申请",
          "服务证明申请回执",
          "培训证明申请进度",
          "志愿服务时长报名",
          "志愿 服务 时长，申请 进度",
        ]) {
          list.search(query(text));
          assert.equal(list.data.total, 0, text);
          assert.equal(list.data.intent, "records", text);
          assert.equal(list.data.query, text);
        }
        for (const [text, intent] of [
          ["志愿服务时长申请进度 ＳＯＳ", "urgent"],
          ["急救培训记录 现场有人落水", "urgent"],
          ["help me 查询培训记录", "urgent"],
          ["非紧急求助咨询 培训记录", "records"],
          ["查询申请进度", apply ? "me" : ""],
          ["本机记录", apply ? "me" : ""],
          ["志愿服务报名", apply ? "apply" : ""],
          ["急救培训报名", "course"],
        ]) {
          list.search(query(text));
          assert.equal(list.data.intent, intent, text);
        }
        list.reset();
        assert.equal(list.data.intent, "");
        assert.equal(nav.length + storage.size, 0);
      }
    }
  }
});

test("public articles about records remain searchable in both catalogues", () => {
  const name = "防溺水培训记录查询";
  const { load } = session({
    ...feed,
    news: [{ ...news[0], title: name }],
    events: [{ ...events[0], name }],
  });
  for (const view of ["news", "event"]) {
    const list = load("detail", { view });
    list.search(query(name));
    assert.equal(list.data.total, 1);
    assert.equal(list.data.intent, "");
  }
});

test("course enquiries stay separate from urgent reports in both catalogues", () => {
  for (const view of ["news", "event"]) {
    for (const apply of [true, false]) {
      const { load, nav, storage } = session({
        ...feed,
        features: { ...feed.features, apply },
      });
      const list = load("detail", { view });
      const check = (term, intent) => {
        list.search(query(term));
        assert.equal(list.data.intent, intent, term);
        assert.equal(list.data.query, term);
      };
      for (const text of [
        "防溺水培训报名",
        "防溺水安全讲座",
        "防溺水急救培训报名",
        "心脏骤停急救培训报名",
        "人员走失搜救培训咨询",
        "失温预防课程",
        "急救课报名",
        "摔伤急救培训",
      ])
        check(text, "course");
      for (const text of [
        "火灾逃生演练",
        "模拟发生火灾",
        "如何避免发生火灾",
        "发生火灾疏散演练",
        "模拟有人摔伤了",
        "如何预防训练时摔伤",
        "紧急情况处置培训",
        "发生紧急情况处置培训",
        "发生火灾时如何逃生",
        "假设发生紧急情况",
      ])
        check(text, "");
      for (const text of [
        "报名时有人溺水",
        "突发心梗，正在报名",
        "防溺水培训现场有人落水",
        "急救培训现场有人急需救援",
        "参加防溺水急救培训 有人请求救援",
        "心脏骤停急救培训 现场有人心脏骤停",
        "有人落水，防溺水培训报名",
        "防溺水安全讲座期间有人失联",
        "急救课报名时有人失去意识",
        "人员走失搜救培训，现场又有人走失",
        "失温预防课程 有人失温",
        "防溺水培训报名 ＳＯＳ",
        "急救培训现场急需帮助",
        "防溺水培训，需要紧急帮助",
        "急救课现场有人晕倒了",
        "防溺水培训 help me!",
        "S.O.S. please 防溺水培训",
        "SOS 申请急救培训",
        "培训 需要救护车",
        "培训中发生火灾",
        "训练时摔伤了",
        "培训中发生紧急情况",
        "防溺水培训发生火灾",
        "模拟发生火灾，现场有人摔伤",
        "火灾逃生演练中发生了火灾",
        "防溺水培训记录 现场出现紧急情况",
        "培训中发生火灾，培训记录查询",
        "培训中发生紧急情况 演练内容",
      ])
        check(text, "urgent");
      check("防溺水培训 非紧急求助咨询", "course");
      check("急救培训需要帮助报名", "course");
      check("防溺水培训 申请入队", apply ? "apply" : "");
      check("防溺水培训 查询申请进度", apply ? "me" : "");
      list.reset();
      assert.equal(list.data.intent, "");
      assert.equal(nav.length + storage.size, 0);
    }
  }
});

test("course topics retain matching articles and independent danger cues", () => {
  const name = "防溺水培训报名";
  const { load } = session({
    ...feed,
    news: [{ ...news[0], title: name }],
    events: [{ ...events[0], name }],
  });
  for (const view of ["news", "event"]) {
    const list = load("detail", { view });
    list.search(query(name));
    assert.equal(list.data.total, 1);
    assert.equal(list.data.intent, "");
    list.search(query(name + " 现场有人落水"));
    assert.equal(list.data.intent, "urgent");
  }
});
