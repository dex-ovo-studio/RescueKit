# Mini 0.2.0-rc.3 · Search public activities and notices

[Issue #17](https://github.com/dex-ovo-studio/RescueKit/issues/17) · [Try this build](README.md)

The home agenda previews the first three configured entries. Choose “全部活动” to see the full list. Search for a location, date or topic. Notice searches cover the title, date and article. Multiple terms narrow results. Open an item and return to the same list. Clearing a query restores the first ten entries in configuration order.

The lists use the current public configuration. A search does not contact a service, persist a query or append it to a detail route. Entries without a match can be cleared with one tap. A deleted item leads back to its list when the section is available. Disabled sections stay unavailable.

## Reproduction and verification

| Scenario | Evidence |
| --- | --- |
| 36 fictional activities and notices | Home binds three activities and the featured notice. All 36 IDs were reachable through successive pages |
| Filter by place and month, then open a detail | The matched ID was preserved and the query was unchanged on return |
| Search for an absent term or literal punctuation | No matches shown. Reset restores the first page |
| Disabled, missing and empty sections | The tests check separate messages and routes |
| Compiled interaction | A 15-row fixture exercised search, paging, reset and detail links in both lists at seven widths |

Windows, Node 24.22, pnpm 11.25.0, Chromium 159. All 31 Node tests, both web intake modes, alternate branding, history, WCC/WCSC and the offline audit passed. The homepage capture uses the existing sample. No additional asset license, dependency or data migration is required. [Device checks](https://github.com/dex-ovo-studio/RescueKit/issues/6) are still pending.

## 中文摘要

首页最多展示三项活动，点“全部活动”查看完整列表。活动和公告支持空格分词检索，每次加载十条。打开详情返回时保留搜索条件。关键词仅保留在当前页面，不进入网络请求或本机存储。原数据顺序、开关和审核流程不变。已用虚构数据完成 31 项测试及 7 种宽度的编译视图检查，未验真机。
