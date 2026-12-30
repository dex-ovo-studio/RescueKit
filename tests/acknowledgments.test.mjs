import test from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { prepareAcknowledgments } from "../tools/acknowledgments.mjs";

function fixture(t) {
  const dir = mkdtempSync(resolve(".test-acknowledgments-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, "input.json");
  const output = join(dir, "acknowledgments.json");
  const project = {
    id: "season-1",
    round: "Season 1",
    title: "Example project",
    aliases: ["Fir", "Spruce", "Cedar"],
  };
  const input = { label: "Example", note: "Thank you", projects: [project] };
  return {
    dir,
    source,
    output,
    project,
    input,
    prepare: () => prepareAcknowledgments(source),
  };
}

test("Local opt-in, public-only metadata, editorial order and stale roster removal", (t) => {
  const { dir, source, output, project, input, prepare } = fixture(t);
  assert.equal(prepare().directory, null);
  const next = { ...project, id: "season-2", round: "Season 2", aliases: [] };
  input.projects.push(next);
  writeFileSync(source, JSON.stringify(input));
  const feature = prepare();
  assert.deepEqual(feature.directory, {
    ...input,
    projects: input.projects.map(({ aliases, ...fields }) => fields),
  });
  feature.write(dir);
  assert.deepEqual(JSON.parse(readFileSync(output, "utf8")), [
    { id: project.id, aliases: project.aliases },
    { id: next.id, aliases: [] },
  ]);
  writeFileSync(source, JSON.stringify({ ...input, projects: [next] }));
  prepare().write(dir);
  assert.deepEqual(JSON.parse(readFileSync(output, "utf8")), [
    { id: next.id, aliases: [] },
  ]);
  rmSync(source);
  prepare().write(dir);
  assert.equal(existsSync(output), false);
});

test("Reject unknown fields, ambiguous links, invalid aliases and oversized or malformed inputs without excerpts", (t) => {
  const { source, project, input, prepare } = fixture(t);
  const bad = [
    null,
    [],
    { ...input, note: "" },
    { ...input, label: "  " },
    { ...input, details: "private-excerpt" },
    { ...input, projects: [] },
    { ...input, projects: [project, project] },
    ...[
      { id: "../a" },
      { id: "Bad link" },
      { id: "a/b" },
      { title: "" },
      { round: " " },
      { aliases: ["\u202eX"] },
      { aliases: [{}] },
      { aliases: ["   "] },
      { aliases: ["x".repeat(65)] },
      { aliases: Array(501).fill("A") },
      { aliases: "alias" },
      { email: "private-excerpt" },
    ].map((change) => ({ ...input, projects: [{ ...project, ...change }] })),
  ];
  for (const raw of [
    ...bad.map((item) => JSON.stringify(item)),
    "private-excerpt {invalid",
    "x".repeat(256 * 1024 + 1),
  ]) {
    writeFileSync(source, raw);
    assert.throws(
      prepare,
      (error) =>
        /Invalid website acknowledgments/.test(error.message) &&
        !error.message.includes("private-excerpt"),
    );
  }
});
