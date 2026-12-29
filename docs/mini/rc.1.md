# Mini 0.2.0-rc.1 · Home and status

[Issue #11](https://github.com/dex-ovo-studio/RescueKit/issues/11) · [Try this build](README.md)

A returning volunteer can now start a lookup directly from the home screen or from an available detail page. Offline visitors see a local record action. The personal page stays in the header. A dedicated button changes stories without a swipe. Dates, titles and locations share a single agenda.

## Reproduction and result

| Case | Before | Verified result |
| --- | --- | --- |
| Connected sample, custom labels | No status caption on home | Both configured captions appear and the buttons open their respective routes |
| No service origin | Returning visitors had to guess where to find their choice | “本机记录” opens the local record |
| Intake disabled | The personal page still described application lookup | Both intake actions and the lookup hint are absent. The profile remains reachable |
| Empty events or an absent event ID | A missing detail could still advertise intake | A single story needs no switch. A missing event shows no application action |

## Local verification

- Windows, Node 24.22, pnpm 11.25.0, Chromium 159. The frozen install and build passed, including 16 Node tests. The browser, custom-brand and offline history suites passed.
- WCC and WCSC compiled the four native pages. The isolated Chromium harness checked widths 280, 320, 375, 390, 430, 768 and 1024 px, including button dimensions, alternate captions, empty data and disabled intake. Connected settings used a test adapter.
- The repository audit reported no flags. Both refreshed screenshots show fictional data. A malformed HTML language attribute in the test harness was corrected before the successful run.
- No new dependencies, external assets, API routes or storage keys. The existing sample illustrations and logo remain under the project notices.

## 中文摘要

首次申请和查进度分别直达对应页面。离线显示“本机记录”，关闭申请收起两个入口。活动按配置顺序排列，轮播支持点按。构建、16 项测试、换标、历史示例、微信离线编译、7 种宽度检查和仓库审计均通过。未使用真人资料。

The tests do not establish native keyboard, physical device, domain or live-service behavior. [Device checks](https://github.com/dex-ovo-studio/RescueKit/issues/6) remain open.
