# Dependencies and assets / 依赖与素材

The pinned lockfile has 39 distinct package versions including platform-specific optional packages. Installed manifests were checked on Windows. For non-installed targets the published manifest integrity was compared with the pinned resolution. This is a license inventory, not a vulnerability assessment or a claim that all targets were built.

| Package | Version | Declared terms | Scope | Evidence |
| --- | --- | --- | --- | --- |
| @esbuild/aix-ppc64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/android-arm | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/android-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/android-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/darwin-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/darwin-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/freebsd-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/freebsd-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-arm | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-ia32 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-loong64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-mips64el | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-ppc64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-riscv64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-s390x | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/linux-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/netbsd-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/netbsd-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/openbsd-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/openbsd-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/openharmony-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/sunos-x64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/win32-arm64 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/win32-ia32 | 0.28.2 | MIT | Optional platform binary | Registry + lock integrity |
| @esbuild/win32-x64 | 0.28.2 | MIT | Optional platform binary | Installed manifest |
| @types/node | 24.10.1 | MIT | Build / tests | Installed manifest |
| @types/react | 19.2.7 | MIT | Build / tests | Installed manifest |
| @types/react-dom | 19.2.3 | MIT | Build / tests | Installed manifest |
| csstype | 3.2.4 | MIT | Build / tests | Installed manifest |
| esbuild | 0.28.2 | MIT | Build / tests | Installed manifest |
| lucide-react | 0.575.0 | ISC + MIT (Feather) | Web bundle | Installed manifest |
| playwright-core | 1.58.2 | Apache-2.0 | Build / tests | Installed manifest |
| prettier | 3.8.1 | MIT | Build / tests | Installed manifest |
| react | 19.2.4 | MIT | Web bundle | Installed manifest |
| react-dom | 19.2.4 | MIT | Web bundle | Installed manifest |
| scheduler | 0.27.0 | MIT | Web bundle | Installed manifest |
| typescript | 5.9.3 | Apache-2.0 | Build / tests | Installed manifest |
| undici-types | 7.16.0 | MIT | Build / tests | Installed manifest |

The web bundle ships React, React DOM, Scheduler and Lucide code. Retain the [complete client notices](../THIRD_PARTY_NOTICES.txt) and esbuild's generated legal file with the build. The native Mini Program uses custom WXSS shapes. No third-party photos or font binaries are included. The project's SVGs are original designs for this package. Two illustrations were generated with OpenAI image generation. [Provenance](ORIGINS.md)

TypeScript and Playwright Core are Apache-2.0 development tools. The npm registry describes Lucide React as ISC, with MIT terms for Feather-derived portions in the distributed license. Keep both. No npm tarballs, compiler binaries, system fonts, browser runtimes, SQLite binaries or WeChat tools are vendored. Redistributors who add these must assess their separate terms.

The CI workflow references MIT-licensed [actions/checkout](https://github.com/actions/checkout/blob/d23441a48e516b6c34aea4fa41551a30e30af803/LICENSE) and [actions/setup-node](https://github.com/actions/setup-node/blob/249970729cb0ef3589644e2896645e5dc5ba9c38/LICENSE). The package manager is pnpm 11.25.0 (MIT). Node.js and the developer tools must be obtained separately.

浏览器包保留 React、React DOM、Scheduler 及 Lucide 的完整许可，包括 Feather 部分的 MIT 声明。其余依赖用于构建、检查和平台适配。工具和字体不随项目源码分发。替换任何素材或添加依赖后，请重新核对授权，保留应有的版权与许可声明。
