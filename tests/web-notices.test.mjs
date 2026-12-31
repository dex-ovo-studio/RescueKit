import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the website build retains package licenses and external legal comments", () => {
  for (const name of ["LICENSE", "NOTICE", "THIRD_PARTY_NOTICES.txt"]) {
    assert.ok(
      readFileSync("dist/website/" + name).equals(readFileSync(name)),
      name + " differs from the distribution notice",
    );
  }
  const legal = readFileSync("dist/website/app.js.LEGAL.txt", "utf8");
  assert.match(legal, /@license React/);
  assert.match(legal, /lucide-react/i);
});
