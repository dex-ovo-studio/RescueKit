# Early public interfaces / 早期公众界面

These are sanitized adaptations of selected source files. Use them to compare the two early public layouts with the maintained [website](../../apps/website/) and [Mini Program](../../apps/miniprogram/). They are offline exhibits. They cannot receive an application, read a receipt or reach a server.

这里保留了两份早期公众界面的脱敏源码，便于对照阅读。示例可离线运行，不提交申请，不读取回执，不处理真实业务。需要部署时使用[主项目](../../README.zh-CN.md)。

| Source / 来源 | Retained / 保留 | Replaced / 替换 |
| --- | --- | --- |
| Website 0.1.0-alpha · 2026-12-12 | [React home](website/home.tsx), [responsive CSS](website/home.css), wordmark, hero, two-column recruitment section, steps and two illustrations | All identity and copy, recruitment policy, images and navigation targets. Buttons scroll within the page. |
| Public Mini Program archive · 2026-12-26 | [Native home](miniprogram/pages/home/index.wxml), [event rows](miniprogram/parts/events.wxml), carousel, dot indicators, notice and service grid, selected WXSS | Rebuilt page controller, local details, public shortcuts, wordmark, art, content and visitor project settings. |

Dates identify the source material. The website version comes from its package manifest. The client archive has no verified client version or Git ID. The imports use current Git timestamps. Source paths, private identifiers, original commits, service code, people and operational workflows remain outside the repository. See [source notes](../../docs/ORIGINS.md) and [NOTICE](../../NOTICE).

官网取自首个可核对提交中的首页。小程序取自公众入口交付包，不能把包名里的其他工程版本当作小程序提交。保留轮播、消息条、服务格、活动行以及首页样式。原项目的身份逻辑、真实记录、素材、内部服务与审核规则未迁入。示例中的文字、日期和插画均用于演示。

## Run from the repository root / 在仓库根目录运行

Use Node.js 24.14+ on 24.x and pnpm 11.25.0. Start in a clean checkout.

```sh
pnpm install --frozen-lockfile
pnpm run build:history
```

- Open `dist/history/website/index.html` directly in a browser. The page uses relative assets. “了解招募” and “查看步骤” move to the corresponding sections.
- Import a copy of `dist/history/miniprogram/` as a separate visitor project in WeChat DevTools. Tap a story, notice, shortcut or event to open a local description. Keep the domain checks enabled.
- To build one client, use `node examples/history/build.mjs website` or `node examples/history/build.mjs miniprogram`. The latter works with just Node. Keep LICENSE, NOTICE and the applicable third-party texts with any redistribution.

官网可直接双击生成的 index.html。微信端单独导入小程序目录的副本，保留游客标识与域名检查。原生模拟器和设备适配仍需另行验收。

The example reads [sample.json](sample.json) and the three demonstration files `mark.png`, `ridge.jpg` and `training.jpg` in [configs/media](../../configs/media/). It never loads the main brand JSON, API settings or database. Run on an unchanged checkout for the supplied art. If you replace files under those names, review the replacements before sharing. Keep the example output separate from deployment and never publish a whole working directory.

示例读取独立的虚构数据与三个同名演示素材。替换素材后需重新确认使用权。默认构建与部署不包含这里的示例，示例构建也不会修改主站和小程序的输出目录。

## Verification / 验证

`pnpm run test:history` builds both examples, checks types, opens the static page offline at four widths and tests the local native page callbacks. Set `BROWSER_PATH` to Chrome or Chromium if needed. With `WX_COMPILER_DIR` set, the same command runs official WCC and WCSC on the native page, its include and styles. CI skips those proprietary compilers. Compilation and local script tests do not establish device compatibility.
