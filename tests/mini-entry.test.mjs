import test from "node:test";
import assert from "node:assert/strict";
import { session } from "./mini-runtime.mjs";

const content = {
  features: { about: true, events: true, apply: true, news: true },
  events: [{ id: "spring", name: "溪谷巡护" }],
};

test("a second way to change stories uses the configured event, then returns to the first slide", () => {
  const { load, nav } = session(content);
  const page = load("home");
  page.nextStory();
  assert.equal(page.data.slide, 1);
  const { key, view } = page.data.stories[page.data.slide];
  page.open({ currentTarget: { dataset: { key, view } } });
  assert.equal(nav[0], "/pages/detail/index?view=event&id=spring");
  for (const current of [-1, 0.5, 2, "0"]) {
    page.slideChange({ detail: { current } });
    assert.equal(page.data.slide, 1);
  }
  page.nextStory();
  assert.equal(page.data.slide, 0);
});

test("an empty feed has one story and does not invent an event or an application", () => {
  const { load } = session({
    ...content,
    features: { events: true },
    events: [],
  });
  const home = load("home");
  home.nextStory();
  assert.equal(home.data.slide, 0);
  assert.equal(home.data.stories.length, 1);
  assert.equal(home.data.stories[0].view, "me");
  assert.deepEqual(
    Array.from(home.data.shortcuts, (row) => row.id),
    ["me"],
  );
  assert.equal(
    load("detail", { view: "event", id: "spring" }).data.available,
    false,
  );
});

test("detail actions share the home connection mode and never promote a missing event", () => {
  for (const miniOrigin of ["", "https://example.org"]) {
    const { load } = session({ ...content, miniOrigin });
    const home = load("home");
    const about = load("detail", { view: "about" });
    assert.equal(about.data.available, true);
    assert.equal(about.data.connected, Boolean(miniOrigin));
    assert.equal(about.data.connected, home.data.connected);
    assert.equal(
      load("detail", { view: "event", id: "missing" }).data.available,
      false,
    );
  }
});
