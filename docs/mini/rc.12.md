# Mini 0.2.0-rc.12 · Training topics and urgent reports

[Downloads and setup](README.md) · [Issue #56](https://github.com/dex-ovo-studio/RescueKit/issues/56)

The previous search hints treated some prevention courses as emergency reports. The word for drowning in a water safety course could hide ordinary actions. A separate report of sudden illness could also be missed when the same query mentioned registration.

The event and news catalogues now recognize specific prevention topics only when paired with a course format. They keep the original text for filtering and check the rest of the query for independent signs of danger. No search term is transmitted or saved. The catalogue cannot accept emergency requests. Contact local emergency services directly in an emergency.

| Example | Expected result |
| --- | --- |
| `防溺水培训报名` | Matching material stays visible. Without a match, the page explains where to find activity instructions. The home contact label appears only when that feature is enabled. |
| `防溺水培训现场有人落水` | Emergency guidance takes priority and the application buttons are hidden. |
| `失温预防课程 查询申请进度` | Without a matching story, an enabled application service can still suggest the relevant status or local record action. |

Course enrolment and applying to join the organization are distinct. The offline tour presents a fixed course lookup immediately after the urgent example. This update adds no new service, configuration key, data store, external asset or dependency. Existing licenses and notices apply.

## Verification

Two new regression cases failed on the previous version. All ten catalogue tests now pass. They cover course titles, matching stories, unrelated registration text, urgent language in either order, disabled applications and clearing a query. Compiled-template tests check the optional contact hint and the permanent safety reminder.

On Windows with Node 24.22.3 and pnpm 11.25.0, all 88 Node tests passed. WCC and WCSC compiled the four pages. Seven view widths, 144 appearance and inset checks, both website browser suites, rebranding, history and repository audit passed. Chrome and Edge each exercised 27 scenes in 1,080 offline layouts and six sample guards without external requests.

Keyword matching is limited. Real-world language and device behavior need separate validation. [Native acceptance #6](https://github.com/dex-ovo-studio/RescueKit/issues/6) remains open.
