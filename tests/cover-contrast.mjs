import assert from "node:assert/strict";

// A single frame avoids false differences while the image resizes or the
// film plays. Measure every pixel behind the text, including wrapped lines.
export async function checkCover(page) {
  const hero = page.locator(".hero");
  const copy = hero.locator(".wrap");
  await page.evaluate(() => document.fonts.ready);
  const prior = await copy.evaluate((el) => {
    const saved = el.style.visibility;
    el.style.visibility = "hidden";
    return saved;
  });
  let frame;
  try {
    frame = await hero.screenshot({ scale: "css", animations: "disabled" });
  } finally {
    await copy.evaluate((el, value) => {
      el.style.visibility = value;
    }, prior);
  }
  const scores = await hero.evaluate(async (hero, data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    const { width, height } = image;
    const ctx = new OffscreenCanvas(width, height).getContext("2d");
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    image.close();

    const linear = (value) => {
      const x = value / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (a, i = 0) =>
      0.05 +
      0.2126 * linear(a[i]) +
      0.7152 * linear(a[i + 1]) +
      0.0722 * linear(a[i + 2]);
    const origin = hero.getBoundingClientRect();
    const scores = {};
    for (const name of [".eyebrow", "h1", "p", ".caption"]) {
      const label = hero.querySelector(name);
      if (!label.getClientRects().length) continue;
      const fg = luminance(
        getComputedStyle(label).color.match(/\d+/g).map(Number),
      );
      let min = Infinity;
      const range = document.createRange();
      for (const text of label.childNodes) {
        if (text.nodeType !== Node.TEXT_NODE || !text.textContent.trim())
          continue;
        range.selectNodeContents(text);
        for (const box of range.getClientRects()) {
          const left = Math.max(0, Math.floor(box.left - origin.left));
          const top = Math.max(0, Math.floor(box.top - origin.top));
          for (let y = top; y < Math.min(height, box.bottom - origin.top); y++)
            for (
              let x = left;
              x < Math.min(width, box.right - origin.left);
              x++
            ) {
              const ratio = fg / luminance(pixels, 4 * (y * width + x));
              min = Math.min(min, Math.max(ratio, 1 / ratio));
            }
        }
      }
      scores[name] = min;
    }
    return scores;
  }, frame.toString("base64"));
  const { width } = page.viewportSize();
  const expected = [".eyebrow", "h1", "p"];
  if (width > 640) expected.push(".caption");
  assert.deepEqual(Object.keys(scores), expected);
  for (const [name, ratio] of Object.entries(scores)) {
    assert.ok(
      Number.isFinite(ratio) && ratio >= (name === "h1" ? 3 : 4.5),
      name + " at " + width + "px has contrast " + ratio.toFixed(2),
    );
  }
  return scores;
}
