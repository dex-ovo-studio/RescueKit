import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  statSync,
} from "node:fs";
import { dirname } from "node:path";
import { Script } from "node:vm";
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (channels) =>
  "#" +
  channels.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function luminance(value) {
  return rgb(value).reduce((total, component, index) => {
    const x = component / 255;
    return (
      total +
      [0.2126, 0.7152, 0.0722][index] *
        (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}

export function contrast(a, b) {
  const l1 = luminance(a),
    l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Keep the configured fill, choose readable button text, and tint only the
// inline accent until it passes against all three surfaces of the same theme.
export function miniColors(brand) {
  function inline(surfaces, target) {
    const channels = rgb(brand);
    for (let step = 0; step <= 100; step++) {
      const candidate = hex(
        channels.map((v) => v + ((target - v) * step) / 100),
      );
      if (surfaces.every((bg) => contrast(candidate, bg) >= 4.5))
        return candidate;
    }
    throw Error("No suitable foreground");
  }
  return {
    buttonText: contrast(brand, "#ffffff") >= 4.5 ? "#ffffff" : "#000000",
    light: inline(["#ffffff", "#f3f5f7", "#f6f8fa"], 0),
    dark: inline(["#182631", "#101820", "#213340"], 255),
  };
}

export function buildMini(cfg, media) {
  const colors = miniColors(cfg.color);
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
    if (file.endsWith(".wxss")) {
      s = s
        .replaceAll("var(--brand)", cfg.color)
        .replaceAll("var(--button-text)", colors.buttonText)
        .replaceAll("var(--accent-light)", colors.light)
        .replaceAll("var(--accent-dark)", colors.dark);
    }
    out(file, s);
  }
  media(root + "assets");
  out("brand.js", "module.exports = " + JSON.stringify(cfg, null, 2) + "\n");
  json("app.json", {
    pages: pages.map((p) => "pages/" + p + "/index"),
    resizable: true,
    lazyCodeLoading: "requiredComponents",
    darkmode: true,
    themeLocation: "theme.json",
    window: {
      navigationBarTitleText: cfg.name,
      navigationBarTextStyle: "@ink",
      navigationBarBackgroundColor: "@surface",
      backgroundColor: "@background",
    },
  });
  json("theme.json", {
    light: { ink: "black", surface: "#ffffff", background: "#f3f5f7" },
    dark: { ink: "white", surface: "#182631", background: "#101820" },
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
    "theme.json",
    "project.config.json",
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
