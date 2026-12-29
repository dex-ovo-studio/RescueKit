import { lstatSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

// Read the two opt-in sources before changing the previous web build. The
// filename and container checks do not replace editorial or licensing review.
export function prepareClips(clips, source = "configs/media") {
  const files = new Map();
  for (const slot of ["wide", "portrait"]) {
    const name = clips?.[slot];
    if (!name) continue;
    const path = join(source, name);
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.size < 12 || stat.size > 12 * 1024 * 1024)
      throw Error("Expected a regular hero film up to 12 MiB: " + slot);
    const data = readFileSync(path);
    const ext = extname(name);
    if (
      ext === ".mp4"
        ? data.toString("ascii", 4, 8) !== "ftyp"
        : data.readUInt32BE(0) !== 0x1a45dfa3 ||
          !data.subarray(0, 512).includes("webm")
    )
      throw Error("Unexpected hero film container: " + slot);
    files.set("intro-" + slot + ext, data);
  }

  // Static hosting serves every file in the export. Retire only the four
  // generated paths, including the previous format after a media change.
  return (dir) => {
    for (const slot of ["wide", "portrait"]) {
      for (const ext of ["mp4", "webm"]) {
        const name = "intro-" + slot + "." + ext;
        const dest = join(dir, name);
        try {
          unlinkSync(dest);
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
        if (files.has(name))
          writeFileSync(dest, files.get(name), { flag: "wx" });
      }
    }
  };
}
