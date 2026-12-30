# RescueKit Mini

[Common errors and recovery / 常见问题与处理](troubleshooting.md) · [Build checks / 本地验证](../verification.md)

The Mini Program has a separate prerelease series. Website and Mini Program builds are versioned separately. Each Mini build includes the four native pages, fictional sample configuration, licensed media and attribution files. The source archive includes the repository at the same revision so you can rebuild it.

小程序独立提供预发布版。网站和小程序分别维护版本。每个小程序包附带演示配置、许可与素材声明，源码包可用于重建。

| Build | What changed / 变更 | Verification / 记录 |
| --- | --- | --- |
| [0.2.0-rc.14](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.14) | Help during an activity and routine enquiries | [Report](rc.14.md) |
| [0.2.0-rc.13](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.13) | Personal record search guidance | [Report](rc.13.md) |
| [0.2.0-rc.12](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.12) | Training topics and urgent reports | [Report](rc.12.md) |
| [0.2.0-rc.11](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.11) | Record confirmation and exact event dates | [Report](rc.11.md) |
| [0.2.0-rc.10](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.10) | Search guidance for urgent help and applications | [Report](rc.10.md) |
| [0.2.0-rc.9](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.9) | Live field checks · 申请必填项核对 | [Report](rc.9.md) |
| [0.2.0-rc.8](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.8) | Contact from the home screen · 首页展开日常联系方式 | [Report](rc.8.md) |
| [0.2.0-rc.7](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.7) | Leave warnings and interrupted submissions · 离开提醒与提交核对 | [Report](rc.7.md) |
| [0.2.0-rc.6](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.6) | Downloadable offline tour · 离线交互导览 | [Report](rc.6.md) |
| [0.2.0-rc.5](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.5) | Page transitions and interrupted forms · 返回与中断恢复 | [Report](rc.5.md) |
| [0.2.0-rc.4](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.4) | Contrast, dark display and larger text · 深色、大字与对比度 | [Report](rc.4.md) |
| [0.2.0-rc.3](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.3) | Activity and notice search · 活动与公告检索 | [Report](rc.3.md) |
| [0.2.0-rc.2](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.2) | Form recovery and records · 表单纠错与回执 | [Report](rc.2.md) |
| [0.2.0-rc.1](https://github.com/dex-ovo-studio/RescueKit/releases/tag/mini-v0.2.0-rc.1) | Home and return paths · 首页与进度入口 | [Report](rc.1.md) |

<img src="../screenshots/mini-home.jpg" alt="Fictional sample in light mode" width="32%"> <img src="../screenshots/mini-night.jpg" alt="Same sample in dark mode with larger text" width="32%"> <img src="../screenshots/mini-apply.jpg" alt="Application in offline visitor mode" width="32%">

## Open the tour / 直接看导览

[Download the offline HTML / 下载离线导览](https://github.com/dex-ovo-studio/RescueKit/releases/download/mini-v0.2.0-rc.14/RescueKit-Mini-0.2.0-rc.14-guide.html) · [Checksums / 校验值](https://github.com/dex-ovo-studio/RescueKit/releases/download/mini-v0.2.0-rc.14/SHA256SUMS.txt)

Open the downloaded file in a current desktop browser. Choose an activity, filter notices, follow the application prompts and view the sample record. The controls move between examples and never accept text. Follow Next from an activity to compare a course search, an incident during a class and a routine enquiry. The notice tour illustrates application and record searches. Back or Escape restores the selected result when returning from a detail page. The file includes the sample media, captions and licenses. No service or WeChat account is required.

保存文件后，核对 SHA-256，用新版浏览器打开。点左边的章节或画面中的按钮即可体验，手机上章节在顶部。点击空表的保存按钮查看纠错提示，再点输入框显示虚构资料。切换深色和大字，按 Esc 或“返回”回到上一步。导览只切换样例，关闭后没有保存记录。微信运行环境和真实投递仍需单独核对。

## Try the native project / 运行原生工程

1. Download the Mini Program ZIP and compare its SHA-256 with the matching entry in `SHA256SUMS.txt`. Extract to a new folder. Import the inner `miniprogram` directory in WeChat DevTools using visitor mode.
2. Start with the fictional sample. Keep `miniOrigin` empty to stay offline. Use a fictional nickname and an example.org address. A local record does not send an application.
3. For a custom build, edit the [public configuration](../customization/README.md), install with `pnpm install --frozen-lockfile`, then run `pnpm run build:mini`. Follow [verification instructions](../verification.md) before distribution.

核对校验值并解压到空目录，用微信开发者工具以游客模式导入内层 `miniprogram`。使用虚构昵称和 example.org 邮箱，只在本机试用。定制时修改公开配置并重新构建。如遇[游客工程导入失败](https://github.com/dex-ovo-studio/RescueKit/issues/6)，可先看上方导览。原生模拟器、真机、隐私授权和合法域名须单独核验。此模板不受理紧急求助。
