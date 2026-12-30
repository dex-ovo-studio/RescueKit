// Local, offline guardrails. Report paths and rule IDs, never matched values.
import { execFileSync } from "node:child_process";
import {
  readFileSync as read,
  existsSync,
  readdirSync,
  lstatSync,
} from "node:fs";
import { join } from "node:path";
const git = (...args) =>
  execFileSync("git", args, { maxBuffer: 64 * 1024 * 1024 });
const decode = (b) => b.toString("utf8");
const errors = new Set();
const forbidden =
  /(^|\/)(acknowledgments\.local\.json|\.env(?:\..+)?|project\.private\.config\.json|node_modules|\.state|dist|\.npmrc|\.ssh|id_rsa|.*\.(?:pem|key|pfx|p12|crt|der|cer|sqlite.*|db|log|sql|zip|gz|bundle|tar|7z|bak|map))($|\/)/i;
const rules = {
  privateKey: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  serviceId: /\bwx[a-f0-9]{16}\b/i,
  connection:
    /\b(?:postgres(?:ql)?|mongodb(?:\+srv)?|redis|mysql):\/\/|https?:\/\/[^\s/]+:[^\s/]+@/i,
  provider:
    /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[\w]{40,}|AKIA[A-Z0-9]{16}|sk-[\w-]{25,}|xox[baprs]-[\w-]{20,})\b/,
  credential:
    /(?:appsecret|api[_-]?key|admin[_-]?key|password|access[_-]?token)\s*["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i,
  mobile: /(?<!\d)1[3-9]\d{9}(?!\d)/,
  nationalId:
    /(?<!\d)\d{6}(?:19|20)\d{2}(?:0[1-9]|1[012])(?:0[1-9]|[12]\d|3[01])\d{3}[\dxX](?!\d)/,
  personalPath:
    /(?:[a-z]:[\\/]Users[\\/]|\/home\/[a-z\d_-]+\/|\/Users\/[^/]+\/)/i,
};
function scan(file, data, output = false) {
  const fail = (t) => errors.add(file + " [" + t + "]");
  if (!output && forbidden.test(file)) fail("excluded path");
  if (data.includes(0)) {
    // GDI+ may write just Unit, PixelsPerUnitX and PixelsPerUnitY.
    // Permit that exact 60-byte segment, and still inspect every other segment.
    const units = Buffer.from(
      "ffe1003a4578696600004d4d002a00000008000351100001000000010100000051110004000000010000000051120004000000010000000000000000",
      "hex",
    );
    const imageData = data.subarray(20, 80).equals(units)
      ? Buffer.concat([data.subarray(0, 20), data.subarray(80)])
      : data;
    const sig = data.subarray(0, 4).toString("hex");
    if (
      !(
        (/\.jpg$/i.test(file) && sig.startsWith("ffd8ff")) ||
        (/\.png$/i.test(file) && sig === "89504e47")
      )
    )
      fail("binary needs review");
    if (
      /Exif\x00\x00|http:\/\/ns\.adobe\.com\/xap|(?:iTXt|tEXt|zTXt)/.test(
        imageData.toString("latin1"),
      )
    )
      fail("image metadata");
    return;
  }
  const text = decode(data);
  for (const [name, re] of Object.entries(rules)) if (re.test(text)) fail(name);
}
let count = 0;
function directory(path) {
  for (const file of readdirSync(path)) {
    const p = join(path, file),
      s = lstatSync(p);
    if (s.isSymbolicLink()) throw Error("Unexpected link in build");
    if (s.isDirectory()) directory(p);
    else {
      scan(p, read(p), true);
      count++;
    }
  }
}
let commits = 0,
  blobs = 0;
if (existsSync(".git")) {
  const seen = new Set();
  for (const rev of decode(git("rev-list", "--all"))
    .trim()
    .split(/\s+/)
    .filter(Boolean)) {
    commits++;
    scan("commit " + rev.slice(0, 10), git("cat-file", "commit", rev));
    for (const row of decode(git("ls-tree", "-r", "-z", rev))
      .split("\0")
      .filter(Boolean)) {
      const [record, path] = row.split("\t");
      const [mode, type, id] = record.split(" ");
      if (
        type !== "blob" ||
        !["100644", "100755"].includes(mode) ||
        forbidden.test(path)
      )
        errors.add("unexpected entry: " + path);
      if (!seen.has(id)) {
        seen.add(id);
        scan(rev.slice(0, 8) + "/" + path, git("cat-file", "blob", id));
      }
    }
  }
  blobs = seen.size;
  for (const file of decode(
    git("ls-files", "-z", "--cached", "--others", "--exclude-standard"),
  )
    .split("\0")
    .filter(Boolean)) {
    if (!existsSync(file)) continue;
    if (lstatSync(file).isSymbolicLink()) throw Error("Unexpected link");
    scan(file, read(file));
  }
} else console.log("No .git directory; history and index checks skipped.");
for (const folder of ["dist/website", "dist/miniprogram", "dist/history", "dist/guide"])
  if (existsSync(folder)) directory(folder);
if (existsSync("dist/runtime.json"))
  scan("runtime.json", read("dist/runtime.json"), true);
console.log({ commits, blobs, outputFiles: count, flags: errors.size });
if (errors.size) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
}
