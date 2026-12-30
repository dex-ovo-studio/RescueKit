import test from "node:test";
import assert from "node:assert/strict";
import { session, mobileBrand } from "./mini-runtime.mjs";

const address = "enquiries@example.org";
const nomail = () => {
  throw new Error("unexpected external action");
};

test("public contact and application controls are independent across five feature switches", () => {
  for (let flags = 0; flags < 32; flags++) {
    const features = {
      contact: !!(flags & 1),
      apply: !!(flags & 2),
      news: !!(flags & 4),
      events: !!(flags & 8),
      about: !!(flags & 16),
    };
    const runtime = session({ features, contact: address }, nomail);
    const { wx, load, nav, alerts, storage } = runtime;
    for (const name of [
      "makePhoneCall",
      "login",
      "setClipboardData",
      "openSetting",
      "sendMessage",
    ]) {
      wx[name] = nomail;
    }
    const home = load("home");
    assert.equal(home.data.displayContact, "");
    home.toggleContact();
    assert.equal(home.data.displayContact, features.contact ? address : "");
    assert.equal(home.data.cfg.features.apply, features.apply);
    home.toggleContact();
    assert.equal(home.data.displayContact, "");
    assert.equal(nav.length + alerts.length + storage.size, 0);
  }
});

test("contact keeps the current story, clears on hide and ignores events from a previous view", () => {
  const { load, nav } = session(
    { features: { contact: true, events: true }, contact: address },
    nomail,
  );
  const page = load("home");
  page.nextStory();
  assert.equal(page.data.slide, 1);
  page.toggleContact();
  assert.equal(page.data.displayContact, address);
  assert.equal(page.data.slide, 1);
  page.onHide();
  page.toggleContact();
  assert.equal(page.data.displayContact, "");
  page.onShow();
  assert.equal(page.data.slide, 1);
  assert.equal(page.data.displayContact, "");
  page.toggleContact();
  page.onUnload();
  page.toggleContact();
  assert.equal(page.data.displayContact, "");
  assert.deepEqual(nav, []);
});

test("show only the active brand's public address and do not turn it into a route", () => {
  const { load, nav } = session(
    {
      features: { contact: true },
      contact: address,
      nav: { ...mobileBrand().nav, contact: "服务咨询" },
    },
    nomail,
  );
  const home = load("home");
  assert.equal(home.data.cfg.nav.contact, "服务咨询");
  home.toggleContact();
  assert.equal(home.data.displayContact, address);
  home.open({ currentTarget: { dataset: { view: "contact", key: address } } });
  assert.deepEqual(nav, []);
  assert(!JSON.stringify(home.data.stories).includes(address));
});
