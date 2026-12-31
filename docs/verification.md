# Verification and API / 验证与接口

| Command | Scope |
| --- | --- |
| `pnpm run build` | Type checking, website bundle, Mini Program package preparation and Node tests |
| `pnpm test` | API and Mini Program tests after a build |
| `pnpm run test:browser` | Chromium with a fresh local service, temporary review key, synthetic records and external requests blocked. [Cover contrast](website/rc.2.md) is sampled behind the rendered text. A separate fixture generates temporary WebM clips to check [optional video](website/rc.1.md) |
| `pnpm run test:brand` | Rebuild a separate example with a different name, color, logo path, empty feeds, custom button labels and both intake modes |
| `pnpm run test:wxml` | Optional official WCC/WCSC compilation plus a Chromium harness at seven widths |
| `pnpm run build:mini-tour` | Optional local HTML walkthrough. Requires the unchanged public sample and official WCC/WCSC tools |
| `pnpm run test:mini-tour` | Play through the generated walkthrough in an offline browser, with ten viewport sizes, two themes and two type sizes |
| `pnpm run test:history` | [Offline historical examples](../examples/history/README.md), browser layout and Mini Program events. Optional local WCC/WCSC when configured. |
| `pnpm run audit` | Offline checks for common credentials, excluded files, identifiers and image metadata. A Git checkout also scans reachable commits, tracked files and new non-ignored files. |

Set `BROWSER_PATH` to a Chrome or Chromium executable. The browser suite auto-detects common desktop paths. The WXML test also needs `WX_COMPILER_DIR` pointing to the local directory containing the official `wcc` and `wcsc` executables, or those executables on PATH. These tools are not redistributed. The WXML test renders compiler output with emulated components. It does not reproduce the WeChat native runtime.

Set `CAPTURE=1` **only in a synthetic test checkout** to write the browser or WXML test captures into `docs/screenshots/`. Inspect every image before staging. A scan cannot establish consent, copyright or absence of all sensitive material.

运行截图只使用合成资料。浏览器测试禁止对外请求。微信测试用官方编译器处理模板与样式，在 Chromium 中运行编译结果与页面脚本，并模拟原生控件。需要另外验证开发者工具、手机、网络域名、隐私授权和键盘行为。源码压缩包没有 Git 对象，历史检查须在完整仓库中执行。

## Offline Mini Program tour / 小程序离线导览

With the tools above and the reviewed public sample, run `pnpm run build:mini-tour` and then `pnpm run test:mini-tour`. Open `dist/guide/RescueKit-Mini.html` from disk. To test an official download after verifying its checksum, use `node tests/mini-tour.mjs /path/to/guide.html` from this checkout. The test compares the viewer script, three media files and license text, then opens all scenes without networking. Use the checkout that matches the release.

The guide generator checks the sample configuration, licensed media, notices and rendered page inputs before it loads page code. Keep local customizations in a different checkout. Normal custom builds use `pnpm run build:mini` and do not require the tour. When the template changes, review the complete input diff and regenerated screens before updating the tested sample digest in `tools/mini-tour/build.mjs`.

在干净的公开样例中生成导览，打开 HTML 即可离线查看。导览拒绝未经核对的配置与素材。定制小程序照常使用 `pnpm run build:mini`，无需更改导览的检查值。导览模拟原生控件和交互，不会调用微信或保存填写内容。

## Website receipt lookup

A well-formed receipt with no matching record gets a different message from a service failure. Editing the field clears the old result or message. A lookup stops after 15 seconds or when the visitor leaves the page. Retrying a lookup does not submit an application.

After building, run `pnpm run test:browser`. The [lookup checks](../tests/web-lookup.mjs) use the local service for a missing record, simulate interrupted and invalid responses, and check that feedback stays on the lookup page. Use synthetic receipts only.

## Website application replies / 官网申请回执

The website waits up to 15 seconds for the application response. A timeout, lost connection, gateway error or malformed receipt can follow a successful write. Check with the organization before submitting again. The warning follows a visitor back to the form during same-tab section changes. Returning to the form does not send a request. The page stores no persistent draft and the service does not deduplicate separate requests.

Run `pnpm run test:browser` after building. The check allows the loopback service to save one synthetic submission, then drops the response. It also simulates gateway errors, incomplete replies and a validation rejection. For a manual check use a disposable local demo, never a live intake service.

The [continuity test](../tests/web-continuity.mjs) runs at 320 and 1440 pixels. It submits twice in one JavaScript task, holds one response and opens receipt lookup. It checks both return orders, a lost response, a rejected request and a reload before revealing a late receipt. Each case must send exactly one application request. The [keyboard check](../tests/web-applicants.mjs) uses Enter and browser Back for both actions in the home banner and recruitment section.

The single-request guard applies to the open document only. A new tab, reload or new visit starts a separate session. Save a displayed receipt before navigating away. If you leave before delivery, return in the original tab and reveal the receipt before closing or refreshing it.

提交后没有拿到有效回执时，组织仍可能已收到申请。请先核实，避免重复提交。点击「返回填写」只会恢复提交按钮。当前页面保留已填内容，刷新或离开后不会恢复。服务明确拒绝申请时，可直接修改。请勿公开个人资料或回执。

## Application progress / 必填项核对

Run `node --test tests/mini-progress.test.mjs` after building. The adapter checks all 16 combinations of the four required items in both the offline and connected modes. It verifies the first remaining item, corrections, hidden results and consent changes. The same local validation rules run again on the actual values delivered by the submit event.

For the offline example, enter a made-up nickname and a valid example.org email, select a direction, then confirm the notice. A count of four means the form passes local checks. Nothing is saved until you choose the save action. Remove consent or erase a field and verify that the count decreases. The read-only guide uses prepared values for these steps.

必填项由昵称、邮箱、服务方向及同意选项组成。进度只表示当前填写情况。线上受理以成功回执为准，结果不明时先向组织核实，不要重复提交。

## General enquiries / 日常咨询

After building, run `node --test tests/mini-contact.test.mjs`. It checks the contact switch independently of applications and the three information modules. In the Mini Program choose the second cover, expand the public contact and collapse it. The selected cover should remain in view. Change pages and return to confirm that the row is collapsed. With contact disabled there should be no contact action. No app-initiated copy, message or call is needed. A public setting is still part of the distributed configuration.

在小程序首页先切换封面，再展开和收起“联系我们”。检查封面位置、长地址换行和无障碍标签。仅关闭申请时仍能按配置查看日常联系方式。关闭联系栏目后入口消失。开关控制显示，公开配置中只能填写可公开的内容。

## Keyboard navigation / 键盘导航

Run `pnpm run test:browser` after building. At 844 × 390, open the menu with Enter and tab to a link. Escape should close it and return focus to the menu button. Reopen it and tab past the final link. The next control should receive focus with the menu closed. On a fresh application page, Tab then Enter should focus the main content and keep `#apply` in the address bar. The next Tab should reach the nickname field.

在窄屏用键盘打开菜单，按 Esc 应收起菜单并将焦点交回菜单按钮。用 Tab 或 Shift+Tab 移出菜单和按钮时，菜单也应收起。首次打开申请页后，按 Tab 选中「跳到正文」，按 Enter 保留当前页面，再按 Tab 应到达昵称输入框。浏览器自动检查不覆盖真机与读屏软件。

## Offline storage / 本机记录

After building the Mini Program, run `node --test tests/mini-storage.test.mjs`. The test adapter simulates failures when saving, reading and clearing a local record. It also checks that hiding a connected result leaves local data intact. These tests use synthetic inputs and do not contact WeChat.

For a separate native check, use a visitor copy with `miniOrigin` empty and `demo` enabled. Submit a fictional name and `demo@example.org`, choose a direction and confirm consent. Reopen the personal page, choose to clear the local record, confirm removal, leave and reopen the page again. The record should stay cleared and no remote receipt should appear. Record the commit and simulator or OS version separately for each run. Keep identifiers, screenshots containing account details and raw logs out of reports.

构建后运行 `node --test tests/mini-storage.test.mjs` 可模拟本机读写和清除失败。另在独立游客工程中用虚构资料保存一次申请。在「我的」中选择清除，先取消一次确认记录仍在，再确认清除并退出。重新进入时，确认记录没有恢复。若清除失败，应保留记录并提示重试。请分别记录模拟器和真机的版本与实际结果，未验证的环境保留待测状态。

## Display checks / 显示检查

After a build, run `node --test tests/mini-appearance.test.mjs` for the generated themes, foreground contrast and text-size fallback. With the official compilers installed, `pnpm run test:wxml` also exercises light and dark appearances, three text sizes, simulated safe insets, keyboard focus and form errors. These checks use Chromium controls. In WeChat, repeat the test with a device in portrait and landscape. Change text size, return to the page and check your selection before submitting.

离线模板检查覆盖明暗两种显示、三档字号、横竖屏和模拟安全区。请另在微信内检查系统导航栏、输入法、复选框、横屏旋转以及从设置返回后的文字尺寸。不能据此认定已通过真机验收。

## Page transitions / 页面返回

Run `node --test tests/mini-navigation.test.mjs` after a build. From the personal page open the form, choose a direction and confirm the notice, switch away and return. Verify that the direction is retained and confirmation is required again. Complete an offline application and tap the record action once. You should return to the originating page. Repeat from home and check that Back does not open another completed form. Keep the example offline.

从“我的”进入申请，选好方向并勾选确认，切到后台再返回。方向应保留，需重新确认才可继续。保存本机记录后返回原来的个人页。再从首页进入申请，完成后打开记录页，系统返回时不应再显示成功页。使用虚构数据，在独立演示副本中测试。

## Recovery and receipts / 纠错与回执

Run `node --test tests/mini-forms.test.mjs` after building. Check the blank form, an invalid address, failed local reads, an uncertain submission and a late response. A lost response may follow a successful write. Check with the organization before returning to the form. There is no automatic resend or server cancellation.

Run `node --test tests/mini-leave.test.mjs` after a build. Check the native warning separately in a test copy. Try a blank page, one field, two fields cleared, a selected direction and a saved local exercise. Leave warnings depend on host support and cannot recover an abandoned draft or prevent the operating system from closing the app.

Save a connected receipt before leaving the page. If you switched away during a pending request, return to that page and tap to reveal the receipt. This applies even if you return before the reply arrives. Closing the page discards an unseen receipt. A status lookup only uses the receipt typed or pasted for this request. Hiding a result clears the view and ignores late replies.

空表提交时逐项查看纠错提示。若提交结果未确认，先向组织核实，确认未提交后再返回填写。填写时在支持的微信环境中尝试启用离开提醒，旧环境会在页内说明未保存内容的处理方式。没有持久草稿。回执只在申请成功后展示一次，若提交途中切到后台，即使先返回再收到回复，也需在原页点按查看。关闭页面会丢弃未查看的回执。在线查询的“隐藏结果”只清理本次显示，不能撤销申请。发版前请使用合成响应演练以上步骤。

## HTTP contract

All operations use POST, JSON and the public `apiPath` prefix. Do not use query strings for credentials or receipts. The service has no credentialed browser cookies. Errors contain an `error` string. Responses are non-cacheable.

| Relative operation | Input | Success |
| --- | --- | --- |
| `apply` | `nickname`, `email`, configured `direction`, `consent: true` | `receipt` shown once and `state` |
| `status` | `receipt` | `state`, `direction`, `created` in Unix milliseconds |
| `review/list` | Optional `before` numeric ID, exclusive | Up to 50 newest rows and `more`. Use the last ID for the next batch. |
| `review/decide` | Numeric `id`, `state` equal to `accepted` or `declined` | `ok` true. Only pending requests may change. |

Reviewer operations require an Authorization header with the Bearer scheme and a server-side key. Missing or disabled features return 404, rejected input 400, invalid authorization 401, mismatched origin 403, an already decided record 409, oversized input 413, incorrect content type 415 and rate exhaustion 429. There is no automatic retry of submissions. Keep receipts private.

审核只接受待处理记录，无法二次改判。申请时只返回一次回执，库中只保存其摘要。持回执可查状态、方向与时间。后台列表含昵称和邮箱，需要独立管理密钥。示例不提供实名、重复申请防护、回执补发或消息通知。
