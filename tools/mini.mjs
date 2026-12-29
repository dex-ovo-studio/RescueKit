import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  statSync,
} from "node:fs";
import { dirname } from "node:path";
import { Script } from "node:vm";
export function buildMini(cfg, media) {
  const root = "dist/miniprogram/";
  const pages = ["home", "detail", "apply", "me"];
  const files = [
    "app.js",
    "app.wxss",
    "parts/events.wxml",
    "service.js",
    ...pages.flatMap((p) =>
      ["js", "wxml", "wxss"].map((ext) => "pages/" + p + "/index." + ext),
    ),
  ];
  const out = (file, data) => {
    mkdirSync(dirname(root + file), { recursive: true });
    write(root + file, data);
  };
  const json = (file, data) => out(file, JSON.stringify(data, null, 2) + "\n");
  for (const file of files) {
    let s = read("apps/miniprogram/" + file, "utf8");
    if (file.endsWith(".js")) new Script(s, { filename: file });
    if (file.endsWith(".wxss")) s = s.replaceAll("var(--brand)", cfg.color);
    out(file, s);
  }
  media(root + "assets");
  out("brand.js", "module.exports = " + JSON.stringify(cfg, null, 2) + "\n");
  json("app.json", {
    pages: pages.map((p) => "pages/" + p + "/index"),
    resizable: true,
    window: {
      navigationBarTitleText: cfg.name,
      navigationBarTextStyle: "black",
      navigationBarBackgroundColor: "#FFFFFF",
      backgroundColor: "#F4F6F9",
    },
  });
  json("project.config.json", {
    projectname: "RescueKit",
    description:
      "RescueKit Mini " + read("apps/miniprogram/VERSION", "utf8").trim(),
    compileType: "miniprogram",
    appid: "touristappid",
    setting: { es6: true, urlCheck: true, minified: true },
  });
  const size = [
    ...files,
    "brand.js",
    "app.json",
    "assets/mark.png",
    "assets/ridge.jpg",
    "assets/training.jpg",
  ].reduce((sum, file) => sum + statSync(root + file).size, 0);
  if (size > 2 * 1024 * 1024)
    throw Error("Reduce the size of your media before packaging");
  console.log(
    "Mini Program:",
    pages.length,
    "pages,",
    size,
    "bytes of source and media",
  );
}
