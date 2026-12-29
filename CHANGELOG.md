# Changelog

## Unreleased

- Keyboard users can jump directly to the current page content. The mobile menu closes on Escape or when focus leaves, keeping the next control visible.
- The offline Mini Program now explains how to recover from local storage errors. If clearing a record fails, it stays visible so the user can try again.
- The website hero now uses the configured application and status labels. The rebrand tests exercise both buttons and their destinations with intake enabled.
- The website now links to the first notice and event below the hero. Each link opens its own item and moves keyboard focus to its summary. The desktop and mobile menus also offer receipt lookup when applications are enabled.
- Preserved the early recruitment website and public Mini Program home as independently buildable, offline source examples. The default deployments are unchanged.
- Fixed Mini Program navigation from stale or disabled actions. The featured event keeps its own route when its ID is `team`, without reusing the first slide's display key.

## 0.1.0-rc.1 · pre-release

- Adapted two early volunteer-service interfaces into a separately maintained website and native WeChat Mini Program.
- Added shared branding, public notices, an event calendar and an optional expression-of-interest flow.
- Added a loopback Node.js service, SQLite persistence, receipt-based status lookup and a single-reviewer queue.
- Added offline Mini Program mode, validation, regression checks, screenshot evidence and redistribution notices.
- Added regression coverage for custom branding, empty feeds and information-only installations.
