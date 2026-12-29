# Mini 0.2.0-rc.5 · Returning to a task

[Issue #23](https://github.com/dex-ovo-studio/RescueKit/issues/23) · [Try this build](README.md)

Tapping twice while a navigation is pending used to issue two opens. Each page now tracks its own transition. If the host declines the request, the visitor sees a retry prompt. A callback from an earlier visit cannot release the next transition.

After saving a local application or viewing a connected receipt, the record action returns to the originating personal page when it is immediately underneath. Otherwise it replaces the completed form when the host supports replacement. Leaving an unfinished form preserves the selected service direction on the current page and asks for fresh confirmation on return.

| Local check | Observed result |
| --- | --- |
| Delayed transition and a second tap | One open request. A failed transition can be retried |
| Synchronous host failure, disabled module and a late callback | Feedback for the failed request only. No navigation from hidden controls |
| Starting from the personal page and from the home page | The adapter verified Back and Replace paths separately |
| Switching away and returning | Direction retained. Confirmation starts unchecked. A new submit remains a user action |

Windows, Node 24.22, pnpm 11.25.0 and Chromium 159. The build passed 48 Node tests. The website, optional media, rebranding, historical examples, WCC/WCSC and offline audit passed. The compiled harness exercised return navigation and fresh confirmation alongside 144 appearance checks. Test fixtures are fictional. No added network operation, dependency, media or storage key.

## 中文摘要

连点只发起一次待完成跳转，跳转失败可重试。提交成功后可返回原记录页，避免反复叠加页面。未提交时切回原页会保留方向，需要重新勾选同意。没有新增存储、后台接口或线上操作。已模拟切换页面与失败回调，[微信原生返回和设备检查](https://github.com/dex-ovo-studio/RescueKit/issues/6)仍需单独验证。
