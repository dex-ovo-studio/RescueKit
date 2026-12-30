# Mini 0.2.0-rc.9 · Required field checks

[Issue #37](https://github.com/dex-ovo-studio/RescueKit/issues/37) · [Try this build](README.md)

The application page now checks nickname, email, direction and consent as you edit. A short summary tells you which item to review next. When all four checks pass, the page says the form has yet to be saved or submitted. Local validation cannot confirm that an organization received an application.

The summary contains only fixed field identifiers, boolean results, a count and a prompt. It stores no field text. The native form is still validated on submit. Leaving an unfinished form clears the consent check. Pending requests, uncertain results and completed forms take precedence over the counter. No new data store, request, dependency, asset license or server migration is required.

## Verification

| Case | Result |
| --- | --- |
| Five new tests on the previous build | All five exposed the missing summary |
| 16 field combinations in each of two modes | Counts and the first missing field matched the existing rules with zero saves, submissions or navigation |
| Erase a value, edit a valid value or revoke consent | The summary updates only when a check changes |
| Interrupt the page or inject a failed request | Fresh consent is required. The summary cannot suggest a successful write |
| Offline guide and compiled views | Sample edits move from three checks to four and back. The result view hides the summary |

Verified on Windows with Node 24.22, pnpm 11.25.0 and Chromium 159. All 70 Node tests passed. Official WCC/WCSC compilation, seven widths, 144 appearance checks, website and optional media, rebranding, history and audit passed. Chrome and Edge each completed 920 offline guide combinations. The updated screenshot uses only the repository's fictional sample. [Native verification](https://github.com/dex-ovo-studio/RescueKit/issues/6) remains open.

## 中文说明

下载 `RescueKit-Mini-0.2.0-rc.9-guide.html` 后在浏览器中打开，进入申请。点输入框查看样例，再勾选或取消同意，观察四项核对结果。浏览器只切换示例，不接收输入。真实小程序中的“已填妥”仅代表本地检查通过。返回、取消勾选、改错或清空字段都会按当前状态更新，不能据此判断已提交或已审核。

改前五条新测试均未通过，改后整仓 70 项通过。两个模式共验证 32 种填写组合。模拟器、系统权限与真机需独立验收。
