import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { session } from "./mini-runtime.mjs";
import { miniColors, contrast } from "../tools/mini.mjs";

test("Mini Program generates matching system navigation and light and dark backgrounds", () => {
  const root = "dist/miniprogram/";
  const app = JSON.parse(read(root + "app.json"));
  assert.equal(app.darkmode, true);
  assert.equal(app.lazyCodeLoading, "requiredComponents");
  assert.equal(app.themeLocation, "theme.json");
  const themes = JSON.parse(read(root + app.themeLocation));
  const style = read(root + "app.wxss", "utf8");
  assert.doesNotMatch(
    style,
    /var\(--(accent-light|accent-dark|brand|button-text)\)/,
  );
  for (const mode of ["light", "dark"]) {
    const theme = themes[mode];
    for (const property of [
      "navigationBarTextStyle",
      "navigationBarBackgroundColor",
      "backgroundColor",
    ]) {
      const ref = app.window[property];
      assert.ok(ref.startsWith("@"));
      assert.ok(theme[ref.slice(1)]);
    }
    const text = theme.ink === "black" ? "#000000" : "#ffffff";
    assert.ok(contrast(theme.surface, text) >= 4.5);
    assert.ok(style.includes(theme.background));
  }
});

test("bright, dark and intermediate brand fills have readable button and inline text", () => {
  assert.equal(contrast("#ffffff", "#000000"), 21);
  assert.equal(contrast("#ffffff", "#ffffff"), 1);
  assert.ok(contrast("#ffffff", "#ffe066") < 1.31);
  const colors = new Set([
    "#ffe066",
    "#bb3227",
    "#0080ff",
    "#777777",
    "#ffffff",
    "#000000",
  ]);
  for (let r = 0; r <= 255; r += 51)
    for (let g = 0; g <= 255; g += 51)
      for (let b = 0; b <= 255; b += 51)
        colors.add(
          "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join(""),
        );
  for (const brand of colors) {
    const { buttonText, light, dark } = miniColors(brand);
    assert(contrast(brand, buttonText) >= 4.5, brand);
    for (const surface of ["#ffffff", "#f3f5f7", "#f6f8fa"])
      assert(contrast(light, surface) >= 4.5, brand);
    for (const surface of ["#182631", "#101820", "#213340"])
      assert(contrast(dark, surface) >= 4.5, brand);
  }
  assert.equal(miniColors("#bb3227").light, "#bb3227");
  assert.equal(miniColors("#ffe066").buttonText, "#000000");
});

test("display follows the host across returns, handles missing system APIs and preserves offline state", async () => {
  const { wx, load, storage } = session({ miniOrigin: "", demo: true });
  for (const slot of ["home", "apply", "me", "detail"]) {
    delete wx.getAppBaseInfo;
    const page = load(slot, slot === "detail" ? { view: "news" } : {});
    assert.equal(page.data.typeScale, "");
    for (const [fontSizeSetting, expected] of [
      [18, ""],
      [19, "type-lg"],
      [26, "type-xl"],
      [16, ""],
      [Infinity, ""],
    ]) {
      wx.getAppBaseInfo = () => ({ fontSizeSetting });
      await page.onShow();
      assert.equal(page.data.typeScale, expected);
    }
    wx.getAppBaseInfo = () => {
      throw Error("unavailable");
    };
    await page.onShow();
    assert.equal(page.data.typeScale, "");
    assert.equal(storage.size, 0);
  }
});

test("appearance changes leave a form choice and its consent untouched", () => {
  const { load, wx, storage } = session({
    miniOrigin: "",
    demo: true,
    features: { apply: true },
  });
  const page = load("apply");
  page.choose({ detail: { value: 0 } });
  page.agree({ detail: { value: ["yes"] } });
  wx.getAppBaseInfo = () => ({ fontSizeSetting: 23 });
  page.onShow();
  assert.equal(page.data.typeScale, "type-xl");
  assert.equal(page.data.choice, 0);
  assert.equal(page.data.consent, true);
  assert.equal(storage.size, 0);
});
