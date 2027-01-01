# Deploying independently / 独立部署

## Static website / 纯展示站

Set `features.apply` and `features.admin` to false. Run `pnpm install --frozen-lockfile` followed by `pnpm run build:web`. Publish only `dist/website/` at the origin root. Keep the license, NOTICE and third-party notices alongside the JavaScript. Serve the index at `/`, JavaScript as JavaScript and CSS as CSS. Hash navigation requires no SPA rewrite. Subdirectory hosting requires adapting asset URLs.

关闭申请和审核功能，按上述命令构建。仅将 `dist/website/` 放在独立站点根目录。保留第三方声明。不要把仓库、数据库或 `dist/` 整体映射到公网。

## Starting the local demo

If the demo reports an incomplete website build, run `pnpm install --frozen-lockfile` and `pnpm run build:web` from the source root, then retry `pnpm run demo`. Building only the Mini Program does not create the website. For a prebuilt demo, extract the complete website archive into a new directory and run `node tools/demo.mjs` there.

For review access, use a private interactive terminal. Redirected output omits the temporary key. Restarting creates a new in-memory session, so finish any test reviews before stopping the demo.

## Website and API / 官网与服务

Build once in a clean checkout. A runtime needs Node 24.14+ on 24.x, `package.json`, `server/main.ts`, `dist/runtime.json`, `dist/website/`, the license, NOTICE and third-party notices. Run `node server/main.ts` in that root. Node strips the TypeScript annotations. No runtime npm install is required for this build.

| Setting | Default | Meaning |
| --- | --- | --- |
| `PORT` | 4173 | Local HTTP listener on 127.0.0.1 |
| `RESCUEKIT_DB` | `.state/demo.sqlite` or `.state/live.sqlite` | SQLite path outside the web root. Create a protected parent directory for a custom path. |
| `RESCUEKIT_ADMIN_KEY` | unset | Disables review when unset. Supply a random secret of 32–256 printable non-space ASCII characters via your secret manager. |
| `RESCUEKIT_ORIGIN` | unset | Exact public origin without a trailing slash. Required with HTTPS when `demo=false`. Without this setting the server accepts loopback hostnames only. |

A local PowerShell example keeps the testing key in the current process. Use only synthetic records. For a temporary memory-only run use `pnpm run demo` instead.

```powershell
$env:RESCUEKIT_ADMIN_KEY = node -p "require('node:crypto').randomBytes(32).toString('hex')"
$env:RESCUEKIT_ADMIN_KEY
pnpm start
```

The second command displays the local key. Run it privately. Never paste a key into an issue, configuration file, URL, repository or screenshot. After stopping the server, remove the variable with `Remove-Item Env:RESCUEKIT_ADMIN_KEY` when no longer needed.

启动目录需包含上述文件。默认仅本机监听，独立运行时没有第三方服务端运行依赖。管理密钥应由密码管理系统注入，浏览器只在当前审核页面的内存中保留。上例仅适用于私人终端中的本机测试。正式环境使用独立服务账号，并限制数据库文件及其父目录的访问权限。

### Before a real deployment / 真实使用前

1. Replace the fictional content, demo contact and privacy notice. Define a lawful purpose, informed consent, data minimization, retention, access, deletion and incident response. Do not collect certificates or identity papers through this template.
2. Put a TLS reverse proxy on the **same host**. Forward the whole site and the configured API path to the loopback listener. Preserve the public Origin header and pass Authorization only to this service. Do not log bodies, credentials or receipts. No permissive CORS is required.
3. Restrict `<apiPath>/review/` to trusted operators through an authenticated gateway. The built-in shared key does not identify individual reviewers. Apply separate per-client rate limits at the edge. The built-in limit is 90 requests per minute per socket peer per group, so clients behind one proxy share a budget.
4. Keep SQLite on a persistent local volume with restrictive permissions and encrypted backups. Test an offline restore to a different location. The starter stores aliases and emails in readable form and has no expiry job. Add appropriate storage controls before accepting real information.
5. Only after review, configure a real notice, an HTTPS origin, the review key and admin flag. Set `demo=false`, rebuild and restart. Use an isolated staging database for acceptance. Check home, notices, apply, lookup and review. Do not combine demo and live records.
6. Keep the previous artifact and a consistent database snapshot. To roll back, stop intake, restore the compatible build and verify migration compatibility using a separate copy first. Reconcile new records before any restore.

正式接收资料前，需要完成告知与同意、保留期限、删除渠道、权限和备份评估。使用同机 TLS 反向代理，保留 Origin，避免记录请求体及认证信息，给审核路径增加独立身份验证。内置限流按直连端分组，代理后的访客共享额度，需在网关另行限流。SQLite 昵称和邮箱为可读字段，无自动过期清理。演示和真实库必须隔离。先在预演环境验收，再决定是否上线。

## WeChat Mini Program / 微信小程序

1. With just Node 24 installed, run `node tools/build.mjs mini` from the source root. The website build and npm packages are optional for this target.
2. In WeChat DevTools choose **Import** and select `dist/miniprogram/`. The generated `project.config.json` contains `touristappid`. If the installed tool requires an account or registered ID, use your own development environment. Do not disable security checks.
3. With an empty `miniOrigin`, forms accept sample input, store only the selected direction and local state, and never contact the API. Clear that state from the personal page. There is no remote receipt in this mode.
4. To connect, set `miniOrigin` to your bare HTTPS origin, retain the same `apiPath` as the server, configure WeChat's request domain, rebuild both clients and restart the service. In a separate untracked packaging copy, set your own AppID and complete the platform privacy requirements. Never add a secret to the Mini Program.
5. Confirm image loading, page links, picker, consent, keyboard, receipt selection, local clearing and network failure on a test device. Test a synthetic request through to a reviewer. Rebuilding regenerates the tourist configuration. Keep packaging changes separate.

原生端可完全独立构建。开发者工具导入生成目录，而非源码目录。游客模式下不配置域名即可体验本机申请。联机需自有 AppID、HTTPS 服务和微信合法请求域名。每次构建会重写游客配置，自有打包参数保存在仓库之外。真机核验输入法、安全区、选择器、回执复制、隐私告知和网络异常后，再走自身的审核与发布流程。
