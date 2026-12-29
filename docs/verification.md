# Verification and API / 验证与接口

| Command | Scope |
| --- | --- |
| `pnpm run build` | Type checking, website bundle, Mini Program package preparation and Node tests |
| `pnpm test` | API and Mini Program tests after a build |
| `pnpm run test:browser` | Chromium with a fresh local service, temporary review key, synthetic records and external requests blocked |
| `pnpm run test:brand` | Rebuild a separate example with a different name, color, logo path, empty feeds, custom button labels and both intake modes |
| `pnpm run test:wxml` | Optional official WCC/WCSC compilation plus a Chromium harness at three widths |
| `pnpm run test:history` | [Offline historical examples](../examples/history/README.md), browser layout and Mini Program events. Optional local WCC/WCSC when configured. |
| `pnpm run audit` | Offline checks for common credentials, excluded files, identifiers and image metadata. A Git checkout also scans reachable commits, tracked files and new non-ignored files. |

Set `BROWSER_PATH` to a Chrome or Chromium executable. The browser suite auto-detects common desktop paths. The WXML test also needs `WX_COMPILER_DIR` pointing to the local directory containing the official `wcc` and `wcsc` executables, or those executables on PATH. These tools are not redistributed. The WXML test renders compiler output with emulated components. It does not reproduce the WeChat native runtime.

Set `CAPTURE=1` **only in a synthetic test checkout** to write the browser or WXML test captures into `docs/screenshots/`. Inspect every image before staging. A scan cannot establish consent, copyright or absence of all sensitive material.

运行截图只使用合成资料。浏览器测试禁止对外请求。微信测试用官方编译器处理模板与样式，在 Chromium 中运行编译结果与页面脚本，并模拟原生控件。需要另外验证开发者工具、手机、网络域名、隐私授权和键盘行为。源码压缩包没有 Git 对象，历史检查须在完整仓库中执行。

## Keyboard navigation / 键盘导航

Run `pnpm run test:browser` after building. At 844 × 390, open the menu with Enter and tab to a link. Escape should close it and return focus to the menu button. Reopen it and tab past the final link. The next control should receive focus with the menu closed. On a fresh application page, Tab then Enter should focus the main content and keep `#apply` in the address bar. The next Tab should reach the nickname field.

在窄屏用键盘打开菜单，按 Esc 应收起菜单并将焦点交回菜单按钮。用 Tab 或 Shift+Tab 移出菜单和按钮时，菜单也应收起。首次打开申请页后，按 Tab 选中「跳到正文」，按 Enter 保留当前页面，再按 Tab 应到达昵称输入框。浏览器自动检查不覆盖真机与读屏软件。

## Offline storage / 本机记录

After building the Mini Program, run `node --test tests/mini-storage.test.mjs`. The test adapter simulates failures when saving, reading and clearing a local record. It also checks that hiding a connected result leaves local data intact. These tests use synthetic inputs and do not contact WeChat.

For a separate native check, use a visitor copy with `miniOrigin` empty and `demo` enabled. Submit a fictional name and `demo@example.org`, choose a direction and confirm consent. Reopen the personal page, clear the local record, leave and reopen the page again. The record should stay cleared and no remote receipt should appear. Record the commit and simulator or OS version separately for each run. Keep identifiers, screenshots containing account details and raw logs out of reports.

构建后运行 `node --test tests/mini-storage.test.mjs` 可模拟本机读写和清除失败。另在独立游客工程中用虚构资料保存一次申请。在「我的」中清除本机记录，退出再进入，确认记录没有恢复。若清除失败，应保留记录并提示重试。请分别记录模拟器和真机的版本与实际结果，未验证的环境保留待测状态。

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
