# Mini 0.2.0-rc.14 · Urgent reports and routine enquiries

[Downloads and setup](README.md) · [Issue #62](https://github.com/dex-ovo-studio/RescueKit/issues/62)

The Events and News catalogues could mistake an explicitly non-emergency enquiry for a distress call. Some reports of danger during a course could point visitors to activity instructions.

The search now recognizes more descriptions of immediate danger, including a person falling into water or losing consciousness, and keeps those reports separate from routine administrative questions. It still lists relevant public articles. Searching does not transmit the text, call anyone or request help.

**In an emergency, contact local emergency services immediately. Never wait for a response from the catalogue.**

## Try the offline tour

After opening an event, follow the examples for an emergency, a class, an incident during that class, a routine enquiry and a records question.

| Example                      | Expected behavior                                                       |
| ---------------------------- | ----------------------------------------------------------------------- |
| `防溺水培训报名`             | The course hint points to activity instructions if no article matches.  |
| `防溺水培训，有人掉水里了`   | The emergency alert has priority. Membership shortcuts are hidden.      |
| `非紧急救援咨询`             | The standard reminder remains visible with the usual catalogue actions. |
| `非紧急救援咨询，有人晕倒了` | The separate report of danger still triggers the alert.                 |

The generated native application requests on-demand component loading through `lazyCodeLoading`. All four page routes stay the same. No runtime speedup has been measured on a device.

## Verification

The additional regression cases exposed missed alerts and false positives in the previous sample. Both catalogues are covered, including feature switches, empty results, mixed searches, matching articles and reset behavior. Restoring the previous manifest and detail controller reproduced the prior digest across all 27 sample inputs.

All 91 Node tests passed, including 13 catalogue tests. WCC and WCSC compiled the four views. Seven widths, 144 appearance and inset combinations, both website browser suites, rebranding, history and repository audit passed. Chrome and Edge each checked the 30-scene tour across 1,200 layouts with eight sample guards and zero external requests.

Keyword matching can miss phrasing or misunderstand intent. It is a local safety reminder. [Device testing #6](https://github.com/dex-ovo-studio/RescueKit/issues/6) remains separate.
