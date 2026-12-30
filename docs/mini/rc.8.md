# Mini 0.2.0-rc.8 · General enquiries on the home screen

[Issue #34](https://github.com/dex-ovo-studio/RescueKit/issues/34) · [Try this build](README.md)

Visitors previously had to open the personal page to find the public contact address. The home page now has a separate contact action. Select it to reveal or collapse the address without changing slides. The address collapses when the page is hidden. Text selection is a deliberate user action. No clipboard write, call, message, login, storage key or service is added.

The existing contact and application switches stay independent. This template does not receive emergency requests. Use only public addresses in published configurations. Hidden content in a public configuration is still distributed.

## Verification

| Test | Observed result |
| --- | --- |
| Three new page adapter tests on the previous build | All three reproduced missing behavior |
| Contact, applications, activities, introduction and notices in 32 combinations | Contact follows its own switch. Toggling does not navigate or make a request |
| Configured label, long fictional address and disabled applications | The compiled control expands, collapses and preserves the story. Tested in seven widths |
| Supported display settings | 144 light, dark, font and inset checks passed |
| Offline guide | 23 samples across ten sizes, two themes and two type scales, 920 combinations each in Chrome and Edge |
| Full build | 65 Node tests passed. Website, optional media, rebranding, history, WCC/WCSC and audit passed |

Verified on Windows with Node 24.22, pnpm 11.25.0 and Chromium 159. The two home screen captures use the original fictional sample with existing licensed imagery. No dependency, configuration migration, API or database change. The generator accepts only the reviewed public sample. [Native device checks](https://github.com/dex-ovo-studio/RescueKit/issues/6) remain open.

## 中文说明

下载 `RescueKit-Mini-0.2.0-rc.8-guide.html`，核对校验值后在浏览器中打开。切换封面，点“联系我们”查看虚构地址，点“收起”继续浏览。原生工程使用公开配置中的栏目名称和联络地址。申请和联系栏目可以分别关闭。导览不发送消息，也不能受理紧急求助。

新增三条针对性测试在改前均未通过。改后整仓构建 65 项通过，另核对 32 种功能组合和两个浏览器各 920 组导览显示。微信原生控件和真机仍需分别验证。
