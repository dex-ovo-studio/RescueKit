import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { config, validate } from "../tools/config.mjs";
import { prepareClips } from "../tools/hero.mjs";

test("Website stills fall back to shared media and reject invalid overrides", () => {
  const { webImages, ...shared } = config();
  assert.deepEqual(validate(shared), shared);
  const valid = {
    hero: "group.jpg",
    teamImage: "map.jpg",
    alt: "Training",
    caption: "Practice",
  };
  assert.deepEqual(validate({ ...shared, webImages: valid }).webImages, valid);
  for (const images of [
    null,
    {},
    { ...valid, alt: "" },
    { ...valid, caption: " " },
    { ...valid, hero: "../track.jpg" },
    { ...valid, teamImage: "https://example.org/other.jpg" },
    { ...valid, teamImage: ["map.jpg"] },
  ]) {
    assert.throws(
      () => validate({ ...shared, webImages: images }),
      /Invalid public configuration/,
    );
  }
});

test("Optional website films use plain, local filenames and keep the old config valid", () => {
  const { heroVideo, ...brand } = config();
  const configure = (video) => validate({ ...brand, heroVideo: video });
  assert.deepEqual(validate(brand), brand);
  for (const video of [
    null,
    [],
    {},
    { portrait: "port.mp4" },
    { wide: "" },
    { wide: "https://example.org/movie.mp4" },
    { wide: "../intro.webm" },
    { wide: "movie.mp4", portrait: "port.jpg" },
    { wide: "clip.mp4", title: "alt" },
    { wide: "movie.webm", portrait: ["portrait.mp4"] },
  ])
    assert.throws(() => configure(video), /Invalid public configuration/);
  for (const video of [
    { wide: "show.webm" },
    { wide: "v-1.mp4", portrait: "v_2.webm" },
  ])
    assert.deepEqual(configure(video).heroVideo, video);
});

test("Web builds replace stale crops and reject missing, oversized or mislabeled containers", (t) => {
  const source = mkdtempSync(".test-clips-"),
    output = mkdtempSync(".test-export-");
  t.after(() => {
    for (const dir of [source, output])
      rmSync(dir, { recursive: true, force: true });
  });
  // Header stubs only. The browser test records and decodes actual frames.
  const clip = Buffer.from("000000186674797069736f6d", "hex");
  const tall = Buffer.concat([
    Buffer.from("1a45dfa300000000", "hex"),
    Buffer.from("webm"),
  ]);
  const files = () => readdirSync(output).sort();
  const clips = { wide: "film.mp4", portrait: "tall.webm" };
  writeFileSync(join(output, "ridge.jpg"), "kept");
  writeFileSync(join(source, clips.wide), clip);
  assert.throws(() => prepareClips(clips, source), { code: "ENOENT" });
  writeFileSync(join(source, clips.portrait), clip);
  assert.throws(() => prepareClips(clips, source), /container/);
  writeFileSync(
    join(source, clips.portrait),
    Buffer.alloc(12 * 1024 * 1024 + 1),
  );
  assert.throws(() => prepareClips(clips, source), /12 MiB/);
  writeFileSync(join(source, clips.portrait), tall);
  prepareClips(clips, source)(output);
  assert.deepEqual(files(), [
    "intro-portrait.webm",
    "intro-wide.mp4",
    "ridge.jpg",
  ]);
  prepareClips({ wide: "tall.webm" }, source)(output);
  assert.deepEqual(files(), ["intro-wide.webm", "ridge.jpg"]);
  prepareClips(undefined, source)(output);
  assert.deepEqual(files(), ["ridge.jpg"]);
});
