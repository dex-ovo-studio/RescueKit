# Website 0.2.0-rc.2 · Readable cover text

[Website downloads](https://github.com/dex-ovo-studio/RescueKit/releases/tag/web-v0.2.0-rc.2) · [Issue #26](https://github.com/dex-ovo-studio/RescueKit/issues/26) · [Previous website version](rc.1.md)

The small team name and location could fade into a bright area of the cover photo. The still image and optional video now share a gradient that follows the text placement on desktop and mobile. The photograph and brand colors stay the same.

## Run the web demo

1. Compare the SHA-256 digest of `RescueKit-Web-0.2.0-rc.2-web.zip` with `SHA256SUMS.txt`, then extract it.
2. Use Node.js 24.x, version 24.14 or later. Run `node tools/demo.mjs` in the folder with `package.json`. The web demo includes the compiled files and needs no dependency installation.
3. Open the printed loopback address. Try a notice, an event or the application and receipt flow. Use fictional details such as `volunteer@example.org`. An interactive terminal generates a temporary review key. Keep it private.
4. Press Ctrl+C to stop the server. Restarting discards all demo records.

The default site uses the included illustration. The [source setup guide](../customization/README.md) explains how to add an authorized background clip. The ZIP contains no video. Existing settings, application records, access rules and the Mini Program do not need to change.

## 官网预览

这一版解决封面亮处的小字难以辨认的问题。静态图和视频使用相同的渐变，电脑端照顾左侧队名与右下角地区说明，手机端让山景上方保持明亮。

核对网页包的 SHA-256 后解压，在含 `package.json` 的目录里用 Node.js 24.x（至少 24.14）运行 `node tools/demo.mjs`。打开终端给出的本机地址，可以阅读公告和活动，或用虚构资料体验申请和回执查询。交互终端里的临时审核密钥仅供自己使用。按 Ctrl+C 停止服务，演示记录会清空。演示站不处理紧急求助。

## Checks for maintainers

- Run `pnpm run build`, `pnpm run test:browser` and `pnpm run test:brand` from the source checkout after installing the locked dependencies.
- The browser tests cover ten widths from 320 to 1440 CSS pixels. Six widths include checks against the still image, on both sides of the 640 px layout change. Rebrand builds exercise the website with applications enabled and disabled.
- The tests take a frame with the text hidden and compare its pixels with the foreground colors over each rendered text line. They require at least 4.5∶1 for small text and the motto, and 3∶1 for the large heading. Bright video frames are checked at 390, 640, 641 and 1280 px. Reduced motion, data saving and failed playback are checked at 1280 px.
- Review your own photos, clips and long names at the sizes your visitors use. These sample checks do not certify an entire site or replace testing on physical devices.
