import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { readFileSync, mkdirSync } from "node:fs";
import { lstat, open } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

type Config = typeof import("../configs/brand.json") & {
  heroVideo?: { wide: string; portrait?: string };
};
type Options = {
  cfg: Config;
  dbPath: string;
  adminKey?: string;
  origin?: string;
  limit?: number;
};
const digest = (s: string) => createHash("sha256").update(s).digest();
class RequestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
function reject(status: number, message: string): never {
  throw new RequestError(status, message);
}
function field(v: unknown, max: number) {
  if (
    typeof v !== "string" ||
    !v.trim() ||
    v.length > max ||
    /[\u0000-\u001f\u007f]/.test(v)
  )
    reject(400, "请检查表单内容");
  return v.trim();
}
async function body(req: IncomingMessage) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || ""))
    reject(415, "需要 JSON 请求");
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > 4096) reject(413, "请求过大");
    chunks.push(part);
  }
  try {
    const v: unknown = JSON.parse(Buffer.concat(chunks).toString());
    if (v && typeof v === "object" && !Array.isArray(v))
      return v as Record<string, unknown>;
  } catch {}
  reject(400, "请求格式错误");
}
const assets: Record<string, string> = {
  "/": "text/html; charset=utf-8",
  "/index.html": "text/html; charset=utf-8",
  "/acknowledgments.json": "application/json; charset=utf-8",
  "/app.js": "text/javascript; charset=utf-8",
  "/app.css": "text/css; charset=utf-8",
  "/theme.css": "text/css; charset=utf-8",
  "/mark.png": "image/png",
  "/ridge.jpg": "image/jpeg",
  "/training.jpg": "image/jpeg",
  "/LICENSE": "text/plain; charset=utf-8",
  "/NOTICE": "text/plain; charset=utf-8",
  "/THIRD_PARTY_NOTICES.txt": "text/plain; charset=utf-8",
  "/app.js.LEGAL.txt": "text/plain; charset=utf-8",
};

function byteRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start <= end) return { start, end };
}

async function serveVideo(
  req: IncomingMessage,
  res: ServerResponse,
  path: string,
  mime: string,
) {
  const file = "dist/website" + path;
  const info = await lstat(file).catch(() => null);
  if (!info?.isFile()) reject(404, "未找到资源");
  const handle = await open(file, "r").catch(() => reject(404, "未找到资源"));
  try {
    const { size, dev, ino } = await handle.stat();
    if (dev !== info.dev || ino !== info.ino) reject(404, "未找到资源");
    // Range applies only to GET. HEAD describes the complete resource.
    const header = req.method === "GET" ? req.headers.range : undefined;
    const range =
      header === undefined
        ? { start: 0, end: size - 1 }
        : byteRange(header, size);
    res.setHeader("Content-Type", mime);
    res.setHeader("Accept-Ranges", "bytes");
    if (!range) {
      res.statusCode = 416;
      res.setHeader("Content-Range", "bytes */" + size);
      res.setHeader("Content-Length", 0);
      res.end();
      return;
    }
    const { start, end } = range;
    if (header !== undefined) {
      res.statusCode = 206;
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
    }
    res.setHeader("Content-Length", end - start + 1);
    if (req.method === "HEAD" || !size) {
      res.end();
      return;
    }
    await pipeline(
      handle.createReadStream({ start, end, autoClose: false }),
      res,
    );
  } finally {
    await handle.close();
  }
}

export function createApp({
  cfg,
  dbPath,
  adminKey,
  origin,
  limit = 90,
}: Options) {
  if (adminKey && !/^[!-~]{32,256}$/.test(adminKey))
    throw Error("Use a random 32–256 character ASCII admin key");
  if (origin && new URL(origin).origin !== origin)
    throw Error("Expected a bare origin");
  if (
    !cfg.demo &&
    (!origin?.startsWith("https://") || !adminKey || !cfg.features.admin)
  )
    throw Error("Live mode requires HTTPS origin, admin feature and admin key");
  const videos = new Map<string, string>();
  for (const variant of ["wide", "portrait"] as const) {
    const source = cfg.heroVideo?.[variant];
    const ext =
      typeof source === "string" && /^[\w-]+\.(mp4|webm)$/.exec(source)?.[1];
    if (ext) videos.set("/intro-" + variant + "." + ext, "video/" + ext);
  }
  const db = new DatabaseSync(dbPath);
  db.exec(
    "CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY, digest BLOB UNIQUE NOT NULL, nickname TEXT NOT NULL, email TEXT NOT NULL, direction TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending') STRICT",
  );
  const buckets = new Map<string, { until: number; n: number }>();
  function checkRate(ip: string, admin: boolean) {
    const now = Date.now(),
      key = ip + ":" + admin;
    for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
    const v = buckets.get(key) ?? { until: now + 60000, n: 0 };
    if (++v.n > limit || buckets.size >= 5000) reject(429, "请稍后重试");
    buckets.set(key, v);
  }
  async function dispatch(req: IncomingMessage, path: string) {
    const admin = path.startsWith("review/");
    if (!cfg.features.apply || (admin && (!cfg.features.admin || !adminKey)))
      reject(404, "服务未启用");
    checkRate(req.socket.remoteAddress || "", admin);
    if (
      req.headers.origin &&
      req.headers.origin !== (origin || "http://" + req.headers.host)
    )
      reject(403, "来源不匹配");
    if (
      admin &&
      !timingSafeEqual(
        digest(req.headers.authorization || ""),
        digest("Bearer " + adminKey),
      )
    )
      reject(401, "管理密钥无效");
    const v = await body(req);
    switch (path) {
      case "apply": {
        const nickname = field(v.nickname, 32),
          email = field(v.email, 120).toLowerCase(),
          direction = field(v.direction, 40);
        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          (cfg.demo && !email.endsWith("@example.org"))
        )
          reject(400, cfg.demo ? "演示只接受 example.org 邮箱" : "请检查邮箱");
        if (v.consent !== true || !cfg.directions.includes(direction))
          reject(400, "请确认申请说明和方向");
        const receipt = randomBytes(24).toString("hex");
        db.prepare(
          "INSERT INTO requests(digest,nickname,email,direction,created) VALUES(?,?,?,?,?)",
        ).run(digest(receipt), nickname, email, direction, Date.now());
        return { receipt, state: "pending" };
      }
      case "status": {
        const receipt = field(v.receipt, 48);
        return (
          db
            .prepare(
              "SELECT state,direction,created FROM requests WHERE digest=?",
            )
            .get(digest(receipt)) ?? reject(404, "未找到该回执")
        );
      }
      case "review/list": {
        const before = Number.isSafeInteger(v.before)
          ? Number(v.before)
          : Number.MAX_SAFE_INTEGER;
        const rows = db
          .prepare(
            "SELECT id,nickname,email,direction,created,state FROM requests WHERE id<? ORDER BY id DESC LIMIT 51",
          )
          .all(before);
        return { rows: rows.slice(0, 50), more: rows.length > 50 };
      }
      case "review/decide": {
        if (
          !Number.isSafeInteger(v.id) ||
          (v.state !== "accepted" && v.state !== "declined")
        )
          reject(400, "无效决定");
        const result = db
          .prepare("UPDATE requests SET state=? WHERE id=? AND state='pending'")
          .run(v.state, Number(v.id));
        if (!result.changes) reject(409, "记录已变更，请刷新");
        return { ok: true };
      }
      default:
        reject(404, "路径不存在");
    }
  }
  const server = createServer(async (req, res) => {
    const url = req.url || "";
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    try {
      if (!url.startsWith("/") || url.startsWith("//")) reject(400, "无效路径");
      if (
        !origin &&
        !/^(?:localhost|127\.0\.0\.1)(?::[0-9]{1,5})?$/.test(
          req.headers.host || "",
        )
      )
        reject(403, "请使用本机地址");
      const path = url.split("?")[0];
      const video = videos.get(path);
      if (video && (req.method === "GET" || req.method === "HEAD")) {
        await serveVideo(req, res, path, video);
        return;
      }
      if (req.method === "GET" && Object.hasOwn(assets, path)) {
        const file = path === "/" ? "/index.html" : path;
        let data;
        try {
          data = readFileSync("dist/website" + file);
        } catch {
          reject(404, "未找到资源");
        }
        res.setHeader("Content-Type", assets[path]);
        res.end(data);
        return;
      }
      if (req.method !== "POST" || !path.startsWith(cfg.apiPath + "/"))
        reject(404, "路径不存在");
      const data = await dispatch(req, path.slice(cfg.apiPath.length + 1));
      res.end(JSON.stringify(data));
    } catch (err) {
      if (res.destroyed || res.headersSent) {
        res.destroy();
        return;
      }
      const known = err instanceof RequestError;
      res.statusCode = known ? err.status : 500;
      res.end(
        JSON.stringify({ error: known ? err.message : "服务暂时不可用" }),
      );
    }
  });
  server.requestTimeout = 15000;
  server.on("close", () => db.close());
  return server;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const cfg = JSON.parse(readFileSync("dist/runtime.json", "utf8")) as Config;
  const env = process.env;
  mkdirSync(".state", { recursive: true, mode: 0o700 });
  const dbPath =
    env.RESCUEKIT_DB || ".state/" + (cfg.demo ? "demo" : "live") + ".sqlite";
  const server = createApp({
    cfg,
    dbPath,
    adminKey: env.RESCUEKIT_ADMIN_KEY,
    origin: env.RESCUEKIT_ORIGIN,
  });
  const port = Number(env.PORT || 4173);
  server.listen(port, "127.0.0.1", () =>
    console.log(
      "RescueKit http://127.0.0.1:" +
        port +
        " / " +
        (cfg.demo ? "demo" : "live"),
    ),
  );
}
