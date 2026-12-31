import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");

const profile = "https://ifdian.net/a/dexstudio";

test("the sponsor button and guide point to D.E.X Studio on Afdian", () => {
  assert.equal(read(".github/FUNDING.yml").trim(), `custom: ["${profile}"]`);
  const guide = read("docs/sponsor.md");
  assert.ok(guide.includes(`](${profile})`));
  assert.ok(guide.includes(`href="${profile}"`));
  assert.ok(guide.includes('src="afdian.png"'));
  const qr = readFileSync(new URL("../docs/afdian.png", import.meta.url));
  assert.equal(qr.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(qr.readUInt32BE(16), qr.readUInt32BE(20));
});

for (const file of ["README.md", "README.zh-CN.md"]) {
  test(`${file} links to a visible, scannable sponsor footer`, () => {
    const parts = read(file).split('<a name="sponsor"></a>');
    assert.equal(parts.length, 2);
    const [intro, footer] = parts;
    const callout = intro.split("\n").find((l) => l.includes("🍗"));
    assert.ok(callout?.includes("D.E.X Studio"));
    assert.ok(callout.includes(profile));
    assert.ok(callout.includes("(#sponsor)"));
    assert.doesNotMatch(footer, /<details\b/i);
    for (const asset of ["docs/drumstick.jpg", "docs/afdian.png"]) {
      assert.ok(footer.includes(`<a href="${profile}"><img src="${asset}"`));
      assert.ok(readFileSync(new URL("../" + asset, import.meta.url)).length);
    }
    assert.ok(footer.includes(`<strong><a href="${profile}">`));
    assert.ok(footer.includes('href="docs/afdian.png"'));
    assert.ok(footer.includes('href="docs/sponsor.md"'));
  });
}
