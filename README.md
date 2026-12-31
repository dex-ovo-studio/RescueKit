<p align="center"><img src="docs/rescuekit.svg" width="80" alt="RescueKit"></p>

# RescueKit

[简体中文](README.zh-CN.md) · [Deployment](docs/deployment/README.md) · [Branding](docs/customization/README.md) · [Security](SECURITY.md)

A website, a native WeChat Mini Program and an optional application queue for rescue associations, community groups and volunteer teams. One public configuration supplies both clients. Visitors can learn about a team, read notices, choose a volunteer role and check an application with a private receipt.

**Starter 0.1.0-rc.1 · Pre-release** · [Apache License 2.0](LICENSE)

🍗 **Sponsor D.E.X Studio** · <https://ifdian.net/a/dexstudio> · [QR code](#sponsor)

[Website prerelease and verification](docs/website/rc.2.md) · [Mini Program builds and verification](docs/mini/README.md) · [Download the offline Mini Program tour](https://github.com/dex-ovo-studio/RescueKit/releases/download/mini-v0.2.0-rc.14/RescueKit-Mini-0.2.0-rc.14-guide.html)

Use fictional data in the demo. The website uses AI-generated training scenes for a fictional team. This project does not handle emergency calls or dispatch.

![The desktop demo shows the team introduction and volunteer actions](docs/screenshots/website.jpg)

## Where it came from

The project adapts early public-facing interfaces from a separately operated volunteer-service system. Its original deployment, identities, integrations and operating procedures remain private. The new API and storage work independently. No prior users, usage numbers or endorsements are attributed to RescueKit. [Source notes](docs/ORIGINS.md) · [Run the two sanitized early layouts offline](examples/history/README.md)

## What you can run

| Component | Included | Standalone use |
| --- | --- | --- |
| Website | Responsive introduction, service areas, notices, activities, contact, application and receipt lookup | Publish a static build with applications off |
| Mini Program | Native home carousel, details, local application exercise and personal view | Empty `miniOrigin` keeps it offline |
| Reviewer | Authenticated queue, filters, pagination, accept or decline | Website route `/#admin` and local API |
| Service | Node HTTP, validation, limited requests, SQLite and receipt digests | No private APIs or platform credentials required |

The website uses React 19, TypeScript, Lucide and esbuild. The Mini Program uses JavaScript, WXML and WXSS with no runtime npm packages. The server uses Node's built-in SQLite module. Sample interface text is in Simplified Chinese.

## Run locally

Use Node.js 24.14 or newer on the 24.x line and pnpm 11.25.0. For a prebuilt demo, see the [release guide](docs/RELEASE.md). From a clean source checkout or unpacked source archive, run the following commands in the repository root. If needed, install pnpm with `npm install --global pnpm@11.25.0`.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run demo
```

Open the loopback URL printed by the launcher. In an interactive terminal it also prints a **temporary local reviewer key**. Submit a made-up alias and `volunteer@example.org`, save the receipt, open `/#admin` on the same port, review the request and query its status at `/#status`. Stop the demo with Ctrl+C. Its records and key disappear on exit.

For persistent local testing use `pnpm start` and open [the local site](http://127.0.0.1:4173). It writes to `.state/demo.sqlite`. The review API is disabled unless `RESCUEKIT_ADMIN_KEY` is configured. See [environment and deployment](docs/deployment/README.md) for the port, database, proxy and live-mode checks.

## Configure each client

- **Website** — Edit [the shared configuration](configs/brand.json) and replace media under `configs/media`. Run `pnpm run build:web`. Serve only `dist/website/` at the domain root with `features.apply` and `features.admin` disabled for a static site. For applications, run the Node service behind HTTPS.
- **Mini Program** — Run `node tools/build.mjs mini` and import `dist/miniprogram/` into WeChat DevTools. The generated project uses a tourist identifier and checks request domains. Keep it offline for development or configure your own approved HTTPS origin. Use your own AppID in a separate packaging copy. Never embed an AppSecret.
- **Acknowledgments** — Add an optional [thank-you note and project directory](docs/website/acknowledgments.md) to the website footer. Only publish approved aliases.
- **Brand and content** — Name, logo, color, motto, contact, labels, modules, notices, events and API settings are documented in the [customization guide](docs/customization/README.md). Rebuild after changes. Configuration is public even when a section is hidden.

## Runtime views

<img src="docs/screenshots/mobile.jpg" width="29%" alt="Website in a narrow Chrome viewport"> <img src="docs/screenshots/mini-home.jpg" width="31%" alt="Compiled Mini Program home in the local Chromium harness"> <img src="docs/screenshots/mini-apply.jpg" width="31%" alt="Compiled Mini Program form in the local Chromium harness">

Left to right, the mobile website, Mini Program home and Mini Program application form. The Mini Program images show actual page scripts and official WCC/WCSC output running through the [Chromium test harness](tests/wxml.mjs). Native widgets are approximated. WeChat simulator and physical device acceptance remain open.

![Review queue with fictional records in a local browser test](docs/screenshots/admin.jpg)

[Website form](docs/screenshots/application.jpg) · [Verification and API](docs/verification.md)

## Repository

| Path | Responsibility |
| --- | --- |
| `apps/website/` | Browser client, shared form controls and review UI |
| `apps/miniprogram/` | Native page sources and offline/API adapter |
| `server/` | Loopback API and SQLite store |
| `configs/` | Public content and authorized sample media |
| `tools/`, `tests/` | Build, local demo, safeguards and regression checks |
| `docs/`, `.github/` | Guides, captures, release notes, CI and contribution templates |

## Maintenance and licensing

This candidate supports one reviewer key and one SQLite instance. It has no account recovery, delivery service, identity proof, retention automation or high availability. The two clients share data only when explicitly connected. No production readiness or response-time commitment is implied.

Read [CONTRIBUTING](CONTRIBUTING.md) before proposing changes. Follow [SECURITY](SECURITY.md) for private disclosures. See [changes](CHANGELOG.md) and [release notes](docs/RELEASE.md).

RescueKit is available under the [Apache License 2.0](LICENSE). Retain [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.txt) and applicable attribution when redistributing. See the [dependency inventory](docs/dependencies.md).

<a name="sponsor"></a>

<h2 align="center">🍗 Buy us a drumstick</h2>

<p align="center">
  If RescueKit saved you time, help D.E.X Studio fix bugs, test updates, and improve the guides.
</p>

<p align="center">
  <strong><a href="https://ifdian.net/a/dexstudio">Sponsor on Afdian · CNY 5/month</a></strong>
</p>

<p align="center">
  <a href="https://ifdian.net/a/dexstudio"><img src="docs/drumstick.jpg" width="185" height="185" alt="Support D.E.X Studio on Afdian"></a>
  <a href="https://ifdian.net/a/dexstudio"><img src="docs/afdian.png" width="185" height="185" alt="Scan to open the D.E.X Studio sponsorship page"></a>
</p>

<p align="center">
  <a href="docs/afdian.png">Full-size QR code</a>
  &nbsp; · &nbsp; <a href="docs/sponsor.md">How it works</a>
</p>

<p align="center"><sub>Tips go to D.E.X Studio for software maintenance only. RescueKit remains free to use.</sub></p>
