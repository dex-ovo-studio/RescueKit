# Mini 0.2.0-rc.7 · Leaving a form

[Issue #28](https://github.com/dex-ovo-studio/RescueKit/issues/28) · [Try this build](README.md)

## What changed

Start an application with fictional details and try to go back. On a supported host the form requests a warning while there is work to lose. Clearing both text fields on an otherwise blank form removes it. When native warnings are unavailable, the form explains what will happen on exit. The sample never saves a draft.

If you switch away during a connected submission, return to the original page and tap to view the receipt once. Save it privately. Leaving the result hides it. Closing a page with an unseen receipt discards it. An uncertain submission still requires a separate check with the organization. Returning never automatically resends the form.

## Reproduction and verification

| Check | Outcome |
| --- | --- |
| Type, erase, choose a direction or change consent | Native adapter observed one warning per active state. No nickname or address in the warning or stored draft |
| Missing host methods, unsupported capability, thrown error or failure callback | Inline guidance appears. A failed refresh of a prior warning is cleaned up after completion |
| Switch away before a reply, return before a reply, or repeat the switch | The connected sample waits for an explicit reveal. No extra submit |
| Disable intake or deliver an obsolete callback | No new action or warning |
| Reject native cleanup or send a late keyboard event | Cleanup retried on return. A hidden or locked form ignored stale input |
| Return to a previously edited form | A new checkbox action is required before submission |
| Fail a local write or interrupt an uncertain request | The local form remains editable. The uncertain action stays locked until separately checked |

The first seven regression cases reproduced six gaps on the previous build. Two follow-up cases covered a failed warning refresh and interrupted writes. A further three cases reproduced a missed cleanup retry, late keyboard events and stale consent following an interruption. The final two cases check cancellation still pending during a second failed registration and focus left behind by blank validation. All 14 cases passed after correction. The full build passed 62 Node tests on Windows with Node 24.22 and pnpm 11.25.0. Official WCC/WCSC compilation, seven widths, 144 appearance checks, the website, optional media, rebranding, history and the offline audit passed. Chrome and Edge each checked 840 tour combinations.

An additional in-memory lifecycle check exercised 40 combinations of delayed cleanup and replacement failures. Twelve had left a stale warning before the last fix. All 40 passed in the final run. Separately, 216 reply sequences and 128 cross-page cases passed using fictional contents and a simulated host. These spot checks are separate from the Node test count.

No new dependencies, media, service calls, persisted fields or database changes. The guide uses the reviewed public sample and shows the fallback as a static example. A real OS may terminate the app without warning. Native confirmation dialogs, gestures and devices still require [separate checks](https://github.com/dex-ovo-studio/RescueKit/issues/6).

## 中文说明

输入昵称或邮箱、选择方向或勾选同意后，支持的微信环境会尝试在离开前提醒。旧环境提供页内说明。离开提醒无法恢复已丢弃的表格，也不能保证系统强制退出时保留内容。

在线提交等待期间切到后台，先收到回复和先返回页面两种顺序均需本人点按查看回执。请在关闭之前妥善保存。未确认提交结果时先向组织核实。默认示例不接收真实申请，不新增资料存储。桌面导览不触发原生弹窗。
