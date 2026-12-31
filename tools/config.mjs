import { readFileSync } from "node:fs";
const fail = (key) => {
  throw new Error("Invalid public configuration: " + key);
};
function shape(obj, keys) {
  const expected = keys.split(" ");
  if (
    !obj ||
    Object.keys(obj).length !== expected.length ||
    expected.some((k) => !Object.hasOwn(obj, k))
  )
    fail(keys);
}
function words(o, keys) {
  for (const k of keys.split(" "))
    if (
      typeof o[k] !== "string" ||
      !o[k].trim() ||
      o[k].length > 1400 ||
      /[\0-\x1f]/.test(o[k])
    )
      fail(k);
}
export function validate(c) {
  const withVideo = !!c && Object.hasOwn(c, "heroVideo");
  const withImages = !!c && Object.hasOwn(c, "webImages");
  shape(
    c,
    "name english motto region color logo hero teamImage contact intro recruit directions nav features apiPath miniOrigin demo privacy news events" +
      (withVideo ? " heroVideo" : "") +
      (withImages ? " webImages" : ""),
  );
  if (withImages) {
    shape(c.webImages, "hero caption teamImage alt");
    words(c.webImages, "hero caption teamImage alt");
    for (const file of [c.webImages.hero, c.webImages.teamImage])
      if (!/^[\w-]+\.jpg$/.test(file)) fail("webImages");
  }
  if (withVideo) {
    const clips = c.heroVideo;
    shape(
      clips,
      clips && Object.hasOwn(clips, "portrait") ? "wide portrait" : "wide",
    );
    for (const name of Object.values(clips))
      if (typeof name !== "string" || !/^[\w-]+\.(mp4|webm)$/.test(name))
        fail("heroVideo");
  }
  words(c, "name english motto region contact intro recruit privacy");
  shape(c.nav, "home about news events apply status contact me");
  words(c.nav, "home about news events apply status contact me");
  shape(c.features, "about news events apply contact admin");
  if (
    ![c.demo, ...Object.values(c.features)].every((x) => typeof x === "boolean")
  )
    fail("flags");
  if (
    !/^#[a-f0-9]{6}$/i.test(c.color) ||
    !/^[^\s@?&#]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(c.contact)
  )
    fail("color/contact");
  if (
    !/^\/[a-z][a-z0-9/-]*[a-z0-9]$/i.test(c.apiPath) ||
    c.apiPath.includes("//")
  )
    fail("apiPath");
  if (
    typeof c.miniOrigin !== "string" ||
    (c.miniOrigin &&
      (!/^https:\/\/[a-z\d.-]+(?::\d+)?$/i.test(c.miniOrigin) ||
        new URL(c.miniOrigin).origin !== c.miniOrigin))
  )
    fail("miniOrigin");
  if (!c.demo && c.privacy.includes("演示"))
    fail("provide a real privacy notice before live use");
  if (
    !/^[\w-]+\.png$/.test(c.logo) ||
    ![c.hero, c.teamImage].every((x) => /^[\w-]+\.jpg$/.test(x))
  )
    fail("media names");
  if (
    !Array.isArray(c.directions) ||
    !c.directions.length ||
    new Set(c.directions).size !== c.directions.length ||
    c.directions.some(
      (x) => typeof x !== "string" || !x.trim() || x.length > 40,
    )
  )
    fail("directions");
  for (const group of ["news", "events"]) {
    const items = c[group],
      fields =
        group === "news"
          ? "id title date detail"
          : "id day month time name place status detail";
    if (
      !Array.isArray(items) ||
      new Set(items.map((i) => i.id)).size !== items.length
    )
      fail(group);
    for (const i of items) {
      shape(i, fields);
      words(i, fields);
      if (!/^[\w-]+$/.test(i.id)) fail("id");
    }
  }
  return c;
}
export function config() {
  return validate(JSON.parse(readFileSync("configs/brand.json", "utf8")));
}
