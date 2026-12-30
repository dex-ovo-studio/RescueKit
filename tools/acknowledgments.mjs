import { lstatSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function ensure(valid) {
  if (!valid)
    throw Error(
      "Invalid website acknowledgments. Check the public input schema.",
    );
}
function fields(value, keys) {
  ensure(value && typeof value === "object" && !Array.isArray(value));
  ensure(
    Object.keys(value).length === keys.length &&
      keys.every((k) => Object.hasOwn(value, k)),
  );
}
function text(value, limit) {
  ensure(typeof value === "string" && value.trim() && value.length <= limit);
  ensure(
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value),
  );
  return value.trim();
}

// Keep even approved bylines out of the shared brand, runtime and JS bundle.
export function prepareAcknowledgments(
  source = "configs/acknowledgments.local.json",
) {
  const file = lstatSync(source, { throwIfNoEntry: false });
  const rosters = [];
  let directory = null;
  if (file) {
    ensure(file.isFile() && file.size <= 256 * 1024);
    const bytes = readFileSync(source);
    // A syntax error from JSON.parse can include an excerpt of the input.
    let data;
    try {
      data = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
    } catch {
      ensure(false);
    }
    fields(data, ["label", "note", "projects"]);
    ensure(
      Array.isArray(data.projects) &&
        data.projects.length > 0 &&
        data.projects.length <= 64,
    );
    const used = new Set();
    const projects = data.projects.map((item) => {
      fields(item, ["id", "title", "round", "aliases"]);
      const { id, aliases } = item;
      ensure(
        typeof id === "string" &&
          /^[a-z][a-z0-9-]{0,47}$/.test(id) &&
          !used.has(id),
      );
      used.add(id);
      ensure(Array.isArray(aliases) && aliases.length <= 500);
      rosters.push({ id, aliases: aliases.map((name) => text(name, 64)) });
      return { id, title: text(item.title, 96), round: text(item.round, 32) };
    });
    directory = {
      label: text(data.label, 32),
      note: text(data.note, 1200),
      projects,
    };
  }
  return {
    directory,
    write(dir) {
      const out = join(dir, "acknowledgments.json");
      rmSync(out, { force: true });
      if (directory)
        writeFileSync(out, JSON.stringify(rosters), { flag: "wx" });
    },
  };
}
