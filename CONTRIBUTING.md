# Contributing / 参与贡献

This is a local release candidate. External contributions open after licensing and public release. Before proposing a change, describe the reusable workflow, the affected modules and how you tested it. No personal data or application receipts in examples, issue reports, screenshots or Git history.

1. Use Node.js 24.14+ on the 24.x line and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`.
2. Work on a topic branch. Keep shared branding in `configs/brand.json`. Change sources in `apps/`, never the generated `dist/`.
3. Run `pnpm run build`, `pnpm run test:browser` with Chrome and `pnpm run audit`. For Mini Program changes, also compile in WeChat DevTools or run `pnpm run test:wxml`. State which environments were actually tested.
4. Check the narrowest supported layouts, an empty feed and disabled application features. Use an isolated database, fictional aliases and example.org email addresses.
5. Add a regression test. Describe migrations, rights to assets, new dependencies and license obligations. Preserve all notices. Keep unrelated formatting changes separate.
6. Review the staged diff and commit only your work. Open a small pull request with the supplied template once the repository is public.

Use [private reporting](SECURITY.md) for security and privacy concerns. Do not include real dispatch data or organization-specific integration code.

本地候选版尚未开放外部贡献。公开后，请先描述通用场景，在独立分支修改源码，保留第三方声明，并使用虚构资料完成构建、测试与审计。提交时注明双端影响、测试环境、未覆盖项及素材授权。禁止提交真实业务记录、凭据、回执、微信私有配置和数据库。安全问题请私下报告。
