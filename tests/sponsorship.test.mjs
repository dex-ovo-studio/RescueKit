import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the README links and GitHub sponsor button point to the same page", () => {
  const path = "docs/sponsor.md";
  for (const file of ["README.md", "README.zh-CN.md"]) {
    const link = read(file).match(/\[🍗 [^\]]+\]\(([^)]+)\)/u);
    assert.equal(link?.[1], path, file);
  }

  const funding = read(".github/FUNDING.yml").trim();
  const location = funding.match(/^custom:\s*"([^"]+)"$/)?.[1];
  assert.equal(
    location,
    "https://github.com/dex-ovo-studio/RescueKit/blob/main/" + path,
  );
  const page = read(path);
  assert.match(page, /D\.E\.X Studio/);
  assert.match(page, /\(\.\.\/README\.md\)/);
  assert.match(page, /\(\.\.\/README\.zh-CN\.md\)/);
});
