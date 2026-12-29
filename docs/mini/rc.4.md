# Mini 0.2.0-rc.4 · Appearance and larger text

[Issue #19](https://github.com/dex-ovo-studio/RescueKit/issues/19) · [Try this build](README.md)

The Mini Program follows light and dark appearance. The four pages recheck the host text setting on return. The build keeps the selected button fill and chooses the label color with sufficient contrast. Text accents are adjusted independently for each background. No new configuration keys are required. Keep `theme.json` with the generated project.

## What was tested

| Test | Result |
| --- | --- |
| Light synthetic brand `#ffe066` | White text previously measured 1.30 to 1. The generated black label measures 16.11 to 1 |
| Palette sample | The six-level RGB grid and additional brand samples met 4.5 to 1 for button labels and inline accents on the tested solid backgrounds |
| Compiled views | Four pages × two appearances × three text sizes × six viewports passed 144 combinations. Both landscape insets, touch dimensions and focus were checked |
| Regression | 35 Node tests passed. Website, alternate brand, information-only mode, history, WCC/WCSC and the offline audit passed |

Windows, Node 24.22, pnpm 11.25.0 and Chromium 159. The captures show the existing fictional brand with its licensed illustrations. No new dependency, personal information, storage or host integration was added beyond reading the font size for display. The website color contract is unchanged.

[Native verification](https://github.com/dex-ovo-studio/RescueKit/issues/6) remains open. The simulated controls do not establish OS keyboard, picker, screen reader or real WeChat behavior. Verify your own photography separately.

## 中文摘要

小程序跟随系统深浅色并在返回页面后重新读取字号。重建后保留品牌按钮底色，自动选用易读的黑字或白字。明暗背景上的强调文字分别调整。四页、六种视口、三档字号和两种外观合计 144 组检查通过。此次新增主题文件，导入时请保留。使用前仍需在微信开发者工具和实机上核对。
