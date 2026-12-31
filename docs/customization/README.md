# Make it your own / 品牌与栏目定制

The single source for both clients is [configs/brand.json](../../configs/brand.json). Edit it in UTF-8, then rebuild. No environment file is loaded automatically. All its values, even hidden sections, can be inspected in a client build. Use public content only.

两端读取同一份 UTF-8 JSON。每次改动后重新构建，需要 API 时重启服务。所有字段都可从客户端读取，包括关闭的栏目。请勿放入个人资料、内部地址和凭证。

| Fields | Meaning / 用法 |
| --- | --- |
| `name`, `english`, `motto`, `region` | Display name, Latin wordmark, slogan and service area / 名称、副标题、口号与服务区域 |
| `color` | Six-digit CSS hex color with at least 4.5:1 contrast against white / 六位十六进制主色，需保证白字对比度 |
| `logo`, `hero`, `teamImage` | Filenames under `configs/media/`. Square PNG and two JPGs. Use letters, digits, hyphens or underscores. / 方形标志、宽幅主图、横版介绍图 |
| `webImages` | Optional website JPG overrides with a cover caption and team image alternative text. The Mini Program keeps the shared images. |
| `heroVideo` | Optional local website clips. See below. / 可选官网横竖版短片，见下文 |
| `intro`, `recruit`, `privacy` | Introduction, application guidance and consent notice / 组织介绍、申请指引、资料用途与同意说明 |
| `contact` | Public contact email / 对外邮箱 |
| `directions` | Unique nonempty role names up to 40 characters / 可申请方向 |
| `nav` | Navigation labels / 首页、介绍、公告、活动、加入、查询、联络和个人中心 |
| `features` | Boolean flags for `about`, `news`, `events`, `apply`, `contact`, `admin` / 各栏目开关 |
| `news` | Objects with unique `id`, `title`, `date`, `detail`. First entry is featured. / 第一条显示在通知栏 |
| `events` | Unique `id`, `month`, `day`, `time`, `name`, `place`, `status`, `detail` strings / 活动按配置顺序显示 |
| `apiPath`, `miniOrigin` | Same-origin API prefix, e.g. `/api`, and optional bare HTTPS origin for WeChat / 官网同源前缀与小程序服务域名 |
| `demo` | Default true restricts email to example.org. Offline Mini Program always uses demo validation. / 演示开关无法代替上线审查 |

## Website updates and recruitment / 官网动态与招募

The website build writes `name` into the initial HTML title as plain text. Names such as `Oak & Fern` display literally even with JavaScript disabled. After startup, the home tab keeps this name. Sections and articles add their own titles. The site does not select a different brand based on browser language. Rebuild after a name change.

- Enable `features.news` and `features.events` independently. A single section fills the content width. With both enabled, the two sections stack on small screens. An enabled but empty feed still has a heading and an empty state.
- When `features.apply` is enabled, the recruitment section at `#join` links to both `#apply` and `#status`. Their labels come from `nav.apply` and `nav.status`. Keep the latter short enough to read in the last step as well. Disabling intake hides the section and both shortcuts.
- After rebuilding, use Tab and Enter to verify that a section jump focuses its heading and that both actions work. Run `pnpm run test:browser` and `pnpm run test:brand` for the narrow and wide layouts.

公告和活动可独立开关。单栏铺满内容区，双栏在手机上依次排列。打开栏目但没有条目时仍显示栏目名和空状态。启用报名后，招募区同时提供报名与回执查询，按钮沿用导航配置，最后一步也会显示查询名称。关闭报名后，招募区和两个入口一起隐藏。重新构建后，可用键盘跳到各栏目，检查标题焦点、报名和查询是否正常。

### Applicant pages

Use distinct names for `nav.apply` and `nav.status`. The website reuses them in page headings and links. Both pages link to each other and back to `#join`. Keep the guidance in `recruit` separate from the required `privacy` notice.

- **First application** (`#apply`). Visitors can expand the recruitment guidance without losing their entries. Leaving the form discards the draft. If a submission is still pending, returning in the same tab shows its progress and keeps the form locked.
- **Receipt delivery**. A successful submission shows the receipt on the original form. If you left that form before delivery, return to `#apply` in the same tab and choose **查看申请回执** to reveal it. Save it privately before leaving. Leaving after viewing, refreshing or closing the page discards the receipt. Anyone with the receipt can look up the result.
- **Existing application** (`#status`). Enter the saved 48-character receipt to see the review status, service direction and submission time. The website never puts the receipt in the link or fills it in for the next visitor. Clearing a lookup empties the field and removes the result from the page. The application remains on the server.

When a visitor opens either page from the header, home banner or recruitment section, browser Back restores keyboard focus to the original control. If the header links are now hidden in a closed menu, focus returns to the menu button and the menu stays closed. Only a fixed control name is saved for focus restoration.

The website uses a light palette even when the operating system prefers dark colors. After changing the brand, run `pnpm run test:browser` to check both paths at 320 and 1440 pixels with a dark system preference. The test uses a temporary in-memory service, checks text contrast and verifies the fields sent in each request.

## Optional website video / 官网可选短片

Keep `hero` as the still image. For an optional silent loop, place your approved files under `configs/media/` and add this top-level member to `configs/brand.json`.

保留 `hero` 静态主图。需要背景视频时，将有权公开的短片放在 `configs/media/`，在品牌配置的顶层增加以下字段。

```json
"heroVideo": { "wide": "coast.mp4", "portrait": "coast-tall.webm" }
```

- Use a short, silent MP4 or WebM, at most 12 MiB per file. Remove private metadata and clear the rights to all footage. Keep the same filename rules as images. The filenames are public. The optional portrait crop is used on portrait screens up to 720 CSS pixels wide.
- Run `pnpm run build:web`. Serve the whole website export or restart the bundled service with the matching build. The browser requests only the relevant clip. It uses the still image if playback fails, reduced motion is enabled or the browser reports data saving. Visitors can play or pause the film. All important text and links stay outside the video.
- Remove the entire `heroVideo` member and rebuild to return to stills. Replace the previous export as a unit, removing any retired film from the host. The Mini Program receives neither the files nor the setting.
- The public demo has no film. Leave clips out of Git. The repository audit deliberately flags unreviewed video binaries in custom builds. Run the public checks against the demo configuration, and review your site's media separately before distributing it.

每个文件不超过 12 MiB，使用无声 MP4 或 WebM，文件名只用英文字母、数字、下划线和连字符，扩展名小写。文件名公开可见。请先清除私密元数据，确认画面可公开。`portrait` 可省略，适用于宽度不超过 720 CSS 像素的竖屏。

运行 `pnpm run build:web` 后，静态站替换整个导出目录，使用配套服务时同时重启。浏览器只请求当前画幅。减少动态效果、浏览器标记省流量或视频播放失败时保留主图，可手动播放。移除整个 `heroVideo` 字段并重新构建即可恢复纯图片，记得移除服务器的旧片。小程序不包含此字段或短片。公开仓使用无视频样例，审计会标记自定义构建中的视频文件，需另行检查素材再分发。

## Visitor shortcuts / 访客常用入口

The first item in each enabled, nonempty feed appears just below the website hero. Put the item you want to feature first. The labels come from `nav.news` and `nav.events`. Keep each item’s `id` stable when editing or reordering entries. Links such as `#news/orientation` and `#events/map` open the matching detail and focus its summary, even after a reload. The two feeds may reuse an ID.

官网主图下方展示公告、活动各自的第一条，栏目名称读取 `nav.news` 和 `nav.events`。把要展示的内容排到首位即可。关闭栏目或清空列表后，相应入口自动隐藏。调整标题、顺序时保留条目 `id`，已分享的链接仍能展开原文并定位到标题。两栏可使用相同的 `id`。

Links to removed items lead to the feed heading, or to the homepage if the feed is empty or disabled. 条目移除后，旧链接会定位到栏目标题，栏目为空或停用时则回到首页。

### Read and share an entry

Browser tabs show the configured navigation label and organization name for enabled sections. The recruitment overview uses its heading. Full entries use their published titles. The home page and disabled sections show just the organization name. Form values and raw URL fragments stay out of the title.

Select a headline below the hero to open the full notice or event in one step. In the list, expand an entry to preview it and select **阅读全文** to open the same reading page. Copy the address to share the full text, including the final `/read`. For example, `#news/orientation/read` opens a notice and `#events/map/read` opens an event. Both use the existing plain-text `detail` field. No extra configuration or server route is required.

The return arrow always opens the matching entry in the list and focuses its summary. Browser Back restores focus to the headline or list summary you came from. Try Tab and Enter, then Back and Forward. After renaming or reordering entries, check that bookmarks still lead to the intended item. A stale reading link follows the same fallback as a stale summary link.

### Application shortcuts

The desktop navigation and mobile menu also use `nav.status` for receipt lookup. Turning off `features.apply` removes both menu entries.

桌面导航和手机菜单也可直接进入回执查询，名称读取 `nav.status`。关闭 `features.apply` 会同时隐藏菜单中的申请和查询入口。

The website service bar uses `nav.about`, `nav.apply`, `nav.status` and `nav.contact`. Each follows its feature switch. Turning off applications removes both the form and lookup actions. The links to the team and contact sections work without the application service.

The optional `webImages` block in `configs/brand.json` selects two local JPGs from `configs/media/`. Place the main subject in the right third of the wide cover and leave space for text on the left. Set `caption` to describe the still and `alt` to describe the team image. Check both desktop and mobile crops. A configured film uses the organization wordmark in place of the still caption. Remove the entire block to use the shared `hero` and `teamImage` files on both clients. Do not reuse the sample's fictional scenes as evidence of field operations.

官网的公众服务栏跟随栏目名称和开关。关闭 `features.apply` 会同时隐藏报名和查询，介绍与联系仍可独立使用。`webImages` 可单独设置官网宽幅主图、图注、队伍介绍图及替代文字，删除整个字段即可在两端共用原图。示例为 AI 生成的演练场景。

### Mini Program display / 小程序显示

The native builder keeps the configured primary fill, chooses dark or light button text, and derives a readable inline accent for each theme. The example theme does not need more configuration fields. Check your own artwork and the website separately, especially if you choose a very light brand color. The generated `theme.json` controls navigation colors and must stay with the Mini Program.

小程序使用系统深浅色和文字大小。大字模式会调整日期、按钮和活动列表。重新换色后请检查小程序与网站各自的实际效果，尤其是图片上方文字和原生复选框。小程序的颜色调整只适用于该端，官网仍需保证白色按钮文字清楚。请保留生成的 `theme.json`。

The Mini Program keeps the first three configured events on the home page. Open the full list to search by name, date, time, place, status or description. For notices, search by title, date or text. Separate multiple terms with spaces. Results preserve the configuration order and appear ten at a time. Queries stay on the list page. Closing the page discards them. Use two digits for the configured month and day.

小程序首页展示配置顺序中的前三项活动。点击“全部活动”可按活动名、日期、时间、地点、状态或正文查找。公告支持标题、日期和正文检索。用空格分开关键词，例如“01/16 读图”。列表每次显示十条。打开详情再返回时保留本次检索，退出列表后清除。建议月份与日期都填写两位数字。

The Mini Program uses the same `nav.apply` and `nav.status` labels on the home and detail pages. When `miniOrigin` is empty, the second action says “本机记录”. Both actions disappear when `features.apply` is disabled. The separate profile button remains available for general information. The story switch cycles only on tap or swipe.

小程序首页和详情页按同一配置显示申请和查询。未配置服务域名时，查询入口改为“本机记录”。关闭申请会同时收起两个按钮，保留个人页。首页第二张图仅在启用活动且有内容时出现。

## Example / 示例

This is a partial change. Merge the fields into the existing object. Keep other required keys. Save a licensed replacement PNG as `configs/media/club.png` first.

```json
{
  "name": "溪谷志愿社",
  "english": "VALLEY VOLUNTEERS",
  "color": "#016458",
  "logo": "club.png",
  "motto": "从身边的小事做起",
  "contact": "club@example.org",
  "apiPath": "/volunteer",
  "miniOrigin": ""
}
```

For an information-only site set `features.apply` and `features.admin` to false. Set `news` or `events` to an empty array for an empty feed. Do not remove keys. If you want to rearrange the navigation, edit the link order in `apps/website/app.tsx` and the shortcuts in `apps/miniprogram/pages/home/index.js`.

这是局部修改示例，请保留其余键。纯展示站关闭申请和审核。空列表使用空数组。为避免窄屏截断，请在 320 像素宽度复核导航和长标题。主图重要人物应靠右，标题区域在左。小程序构建对源码和素材总量设置 2 MiB 检查，最终包体以微信开发者工具为准。

Use `pnpm run build` and `pnpm run test:browser` after editing. Review disabled states, image rights, links, colors, privacy text and narrow layouts before adoption.
