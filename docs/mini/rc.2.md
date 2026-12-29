# Mini 0.2.0-rc.2 · Form recovery and receipts

[Issue #13](https://github.com/dex-ovo-studio/RescueKit/issues/13) · [Try this build](README.md)

Volunteers now see what needs correcting at each field. If a connected request times out, check with the organization before returning to the form. A new attempt requires fresh consent and a deliberate submit. The template does not offer withdrawal, duplicate detection or receipt recovery.

| Reproduction | Result |
| --- | --- |
| Submit an empty form | Four corrections appear with their fields. The first invalid text input receives focus |
| Submit twice during one pending request | Only one request reaches the test adapter |
| Simulate a timeout, a server error or an incomplete success | The outcome is marked uncertain. No automatic retry |
| Leave the page before a successful reply | The hidden view contains no receipt. Return to the same page and tap to see it once. Closing the page discards it |
| Hide a lookup while the reply is pending | The late reply cannot replace the hidden result |
| Cancel local removal or simulate a failed write | The previous record remains available. Confirmed removal can be retried |

## Verification

Windows, Node 24.22, pnpm 11.25.0 and Chromium 159. The build passed 27 Node tests, including 11 new form cases. Website, brand and history checks passed. WCC/WCSC and the offline Chromium harness covered four pages at seven widths. The compiled picker now receives options in the same JavaScript context as the template, so a missing option array fails the test. The build and source audit reported no flags.

The sample uses fictional data. The application screenshot contains no receipt. No external artwork, dependency, API endpoint or storage key was added. Connected responses are simulated or local. The native keyboard, picker, platform privacy prompts and real devices still need [separate checks](https://github.com/dex-ovo-studio/RescueKit/issues/6).

## 中文摘要

昵称、邮箱、服务方向和同意选项分别提示错误。提交超时或结果不完整时停止继续提交，向组织确认未收到后可重新勾选再提交。在线回执需及时保存，隐藏查询结果不会撤销申请。本机记录支持取消清除和失败后重试。构建 27 项、四页七宽、换标与历史示例通过，未实测微信真机。
