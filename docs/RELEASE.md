# RescueKit v0.1.0-rc.1

This pre-release combines a public website, a native WeChat Mini Program and an optional application review service. The demo uses fictional records. Use the separate [deployment guide](deployment/README.md) before enabling intake.

## Choose a package / 选择发行包

| Archive suffix | Contents | How to start |
| --- | --- | --- |
| `source.zip` | All tracked files from the release commit | Follow the [source quick start](../README.md) |
| `web.zip` | Website, review UI and Node service | From the extracted folder run `node tools/demo.mjs` in a private interactive terminal with Node 24.14+ on 24.x |
| `miniprogram.zip` | Generated tourist project and notices | Import the inner `miniprogram` folder into WeChat DevTools |

Use the accompanying SHA256SUMS.txt to check the archive before extracting. For the web package no npm install is needed. The demo listens on loopback and prints the URL and a temporary reviewer key in an interactive terminal. Use an alias and an example.org email. Stop with Ctrl+C to discard the in-memory data. The default Mini Program exercise is offline and stores only the chosen direction and local state.

下载后先用 SHA256SUMS.txt 核对完整性。源码版按[中文快速开始](../README.zh-CN.md)运行。网页预构建包解压后在包含 package.json 的目录运行 `node tools/demo.mjs`，无需安装 npm 依赖。交互终端会显示本机网址和临时管理密钥。仅用虚构资料，按 Ctrl+C 停止。小程序包只导入其中的 `miniprogram` 目录，游客模式不会连接网页服务。

## Verification scope / 验证范围

- The website, application flow and review UI were exercised on a local service in Chrome.
- The Mini Program templates and styles were compiled with WCC and WCSC. The included captures use a Chromium harness and simulated controls. WeChat simulator and physical device acceptance are outstanding.
- Single reviewer key and SQLite. No identity proof, message delivery, automated retention or emergency dispatch.
- Licensed under [Apache-2.0](../LICENSE). Retain [NOTICE](../NOTICE) and [third-party notices](../THIRD_PARTY_NOTICES.txt).

微信端完成原生模板与样式编译及本地模拟测试。开发者工具模拟器、真机、微信域名与平台隐私流程仍待验证。请勿用于真实接警或调度。
