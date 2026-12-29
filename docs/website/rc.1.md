# Website 0.2.0-rc.1 · Visitor navigation and optional video

[Website prerelease](https://github.com/dex-ovo-studio/RescueKit/releases/tag/web-v0.2.0-rc.1) · [Visitor navigation](https://github.com/dex-ovo-studio/RescueKit/issues/14) · [Background video](https://github.com/dex-ovo-studio/RescueKit/issues/21)

This is the first separate website prerelease. The combined starter and the Mini Program keep their own versions. The example organization and records are fictional. The sample site handles volunteer interest and has no emergency dispatch function.

## Try the website

1. Verify the web ZIP against `SHA256SUMS.txt` and extract it. Open a private terminal in the folder containing `package.json`.
2. With Node.js 24.x (24.14 or later), run `node tools/demo.mjs`. The web ZIP already contains the compiled site. No package installation or service account is needed.
3. Open the printed loopback URL. Try a notice and an event from the home page. Use the keyboard to return to the menu and open receipt lookup. To try the application flow, use an alias and `volunteer@example.org`.
4. The interactive terminal prints a temporary review key. Keep it private. Press Ctrl+C to stop the demo and discard its in-memory records. Restarting creates a fresh demo.

## 官网试玩

下载网页预构建包，用 `SHA256SUMS.txt` 核对后解压。在含 `package.json` 的目录里，用 Node.js 24.x（至少 24.14）执行 `node tools/demo.mjs`。打开终端给出的本机网址即可，无需安装依赖或提供账号。可从首屏查看公告和活动，使用虚构昵称和 `volunteer@example.org` 体验申请、审核与回执查询。交互终端生成的临时审核密钥仅供自己使用。按 Ctrl+C 停止，演示记录随进程退出清空。演示站不受理紧急求助。

## What changed

- Desktop and mobile navigation offer direct receipt lookup when intake is enabled. Both home buttons follow the configured labels. A keyboard skip link reaches the current page, and the mobile menu closes on Escape or focus exit.
- The first notice and event link to their own summaries. Bookmarks remain scoped to the correct feed even if two entries share an ID. Unavailable entries return focus to the relevant section.
- The default home page keeps its still image. Site owners can configure a local silent loop with an optional portrait version. A visitor can pause it, leave the page and return without restarting it. Reduced motion and reported data saving start with the still image. Playback errors restore the cover and allow retrying.
- The built-in server supports single byte ranges for the configured videos. The Mini Program export omits both the clips and their configuration. No application records, permissions, dependencies or required settings changed.

本版保留静态封面。要启用背景视频，请在源码版按[品牌定制说明](../customization/README.md)配置已获授权的横版和可选竖版文件。仓库与预构建包均不附带短片。访客暂停后，在同一网页中切换栏目再返回，视频会保持暂停。省流量或减少动态效果时默认显示封面。小程序导出包不含短片及视频配置。

## Verification

| Coverage | Local result |
| --- | --- |
| Build and service | 44 tests passed, including media packaging, range handling, application and receipt checks |
| Website | Chromium at seven widths, default brand plus four alternate builds with intake on and off |
| Optional media | Locally generated WebM clips exercised rotation, pause, reduced motion, data saving, failed playback and retry. Synthetic H.264 clips played in Chrome and Edge. The static export passed six viewport checks including both sides of the 720 px breakpoint |
| Other clients | Historical examples passed. Four compiled Mini Program views passed seven widths and 144 appearance, text and inset combinations in a Chromium harness using WCC and WCSC |
| Distribution | The public sample uses the existing licensed images and includes the license, notices and dependency attributions. No video or live data is bundled |

Tested on Windows with Node.js 24.22, pnpm 11.25.0 and Chromium 159. Safari, devices, real hosting and live intake remain unverified. Review your own media, contact details, permissions, data handling and [deployment settings](../deployment/README.md) before hosting a site.
