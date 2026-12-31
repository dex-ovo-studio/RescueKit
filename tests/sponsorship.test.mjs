import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("GitHub and both READMEs link to the public D.E.X Studio profile", () => {
  const profile = "https://ifdian.net/a/dexstudio";
  const funding = read(".github/FUNDING.yml").trim();
  assert.equal(funding, `custom: ["${profile}"]`);

  for (const file of ["README.md", "README.zh-CN.md"]) {
    const line = read(file)
      .split("\n")
      .find((l) => l.includes("🍗"));
    assert.ok(line?.includes("D.E.X Studio"), file);
    assert.ok(line.includes(profile), file);
    assert.ok(line.includes("(docs/sponsor.md)"), file);
  }

  const page = read("docs/sponsor.md");
  assert.ok(page.includes(`](${profile})`));
  assert.ok(page.includes(`href="${profile}"`));
  assert.ok(page.includes('src="afdian.png"'));
  const qr = readFileSync(new URL("../docs/afdian.png", import.meta.url));
  assert.equal(qr.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(qr.readUInt32BE(16), qr.readUInt32BE(20));
});
