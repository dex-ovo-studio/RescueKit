# Mini 0.2.0-rc.13 · Personal record search guidance

[Downloads and setup](README.md) · [Issue #60](https://github.com/dex-ovo-studio/RescueKit/issues/60)

A search for volunteer hours could suggest opening a membership application receipt. A search for first aid training hours could suggest course enrollment. Both shortcuts sent visitors to an unrelated task.

Events and News now explain that the catalogue searches public entries when no result matches a personal hours, service record or proof query. The reset control stays available. The new hint works with applications enabled or disabled. It adds no account integration, storage or external requests.

## Try it

| Search or action                                   | Expected result                                                               |
| -------------------------------------------------- | ----------------------------------------------------------------------------- |
| `志愿服务时长申请进度`                             | The sample explains the scope of the catalogue and hides application actions. |
| `急救培训时长`                                     | The same message appears without a course registration hint.                  |
| A matching article title about training records    | The article is still listed.                                                  |
| A report of immediate danger with a record request | Emergency guidance takes priority.                                            |
| Clear the search                                   | The full list and its usual enabled actions return.                           |

In the offline tour, open **时长查询提示** after the course example. Clear the filter to see the normal catalogue actions. In an emergency, contact the local emergency services directly.

## Verification

The regression failed on the previous sample and passed after the change. The tests cover Events and News, existing articles, the reset control, offline and connected configurations, disabled applications and urgent reports. Compiled WXML checks the text and visibility of the relevant controls. The guide uses the same two changed detail-page inputs as the sample.

On Windows, all 90 Node tests passed. WCC and WCSC compiled all four pages. The browser suite covered seven widths and 144 appearance and inset combinations. Website navigation, branding, history and repository audit passed. Chrome and Edge each checked 28 offline scenes across 1,120 layouts with seven sample guards and no external requests.

Keyword matching cannot interpret every phrase. [Native acceptance #6](https://github.com/dex-ovo-studio/RescueKit/issues/6) remains open. Browser and compiler checks do not establish WeChat device behavior.
