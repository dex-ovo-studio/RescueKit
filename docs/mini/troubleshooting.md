# Mini Program troubleshooting / 小程序常见问题

[Versions and downloads](README.md) · [Test setup](../verification.md) · [Security reporting](../../SECURITY.md)

The public example is for volunteer interest. It cannot receive emergency calls. Use made-up aliases and example.org addresses for local checks. Never post an application receipt, developer ID, personal details or unedited logs.

| Symptom | What to do | Record |
| --- | --- | --- |
| DevTools returns a system error with code 1 during visitor import | Confirm that the extracted `miniprogram` folder contains `project.config.json`. A visitor import failed on one tested installation. The cause is unconfirmed. Use the offline guide to inspect the sample, and keep native acceptance open | [#6](https://github.com/dex-ovo-studio/RescueKit/issues/6), [#25](https://github.com/dex-ovo-studio/RescueKit/issues/25) |
| The guide generator refuses the sample | Use the release checkout with its original configuration and media. For your own organization use `pnpm run build:mini`. Do not replace a digest merely to make a custom guide pass | [rc.6](rc.6.md) |
| Contact is missing on the home page | Check the public contact switch and rebuild the current Mini Program. A configured address is for general enquiries only. The application switch is separate | [rc.8](rc.8.md) |
| The sample shows a local record instead of a receipt | An empty `miniOrigin` keeps the sample on the device. Only the last direction is retained. A local record does not reach a reviewer | [rc.1](rc.1.md) |
| The form shows four checks but there is no record | Local checks only describe the form. Before any attempt, use the explicit save or submit button. If the result of an earlier attempt is uncertain, check with the organization first | [rc.9](rc.9.md) |
| The app cannot confirm whether a submission succeeded | Check with the receiving organization. Only return to editing after confirming that the earlier submission did not arrive. A new attempt requires a deliberate submit | [rc.2](rc.2.md) |
| A search for urgent help shows a reset button and no guidance | For a real emergency, call local emergency services immediately. The catalogue cannot send a request for help. Update to rc.10 to see guidance for common urgent terms, including when a story matches | [#50](https://github.com/dex-ovo-studio/RescueKit/issues/50), [rc.10](rc.10.md) |
| A search for application status shows no action | Check whether applications are enabled. Use the home page if a matching story takes precedence. In offline builds only a local record can be viewed | [rc.10](rc.10.md) |
| A list is empty or a previous item is gone | Clear the on-device filter and reopen the list. A module can be turned off, and past links may no longer match current sample IDs | [rc.3](rc.3.md) |
| A January event search also finds November dates | Use a complete month and day. Earlier builds could match a substring of another date. A complete date is now compared to both calendar fields | [#53](https://github.com/dex-ovo-studio/RescueKit/issues/53) |
| A previous Clear confirmation no longer works | Check the current local record, open a fresh confirmation and retry only if you still want to remove that record. A page exit or changed record invalidates the previous prompt | [#54](https://github.com/dex-ovo-studio/RescueKit/issues/54) |
| A prevention course is mistaken for an urgent report | Update to rc.12 and use the full course title. The application entry is for joining the organization. Check activity instructions for enrolment. In a real emergency, contact local emergency services immediately | [#56](https://github.com/dex-ovo-studio/RescueKit/issues/56) |
| An hours query leads to a course or a membership receipt | Update to rc.13 or later. Events and News search public items. Personal hours and certificates cannot be retrieved here. Clear the query to return to the catalogue | [#60](https://github.com/dex-ovo-studio/RescueKit/issues/60) |
| A report of danger during a course only shows course advice | Update to rc.14 or later. The catalogue recognizes additional distress phrases, but it cannot send help. Contact local emergency services directly and do not wait for a response from the catalogue | [#62](https://github.com/dex-ovo-studio/RescueKit/issues/62) |
| Colors or text size differ from the guide | Check the host appearance and font setting and return to the page. The guide has its own display controls | [rc.4](rc.4.md) |
| A page fails to open | Wait for the retry prompt before tapping the same action again. Repeated taps during one transition are ignored | [rc.5](rc.5.md) |
| There is no system warning when leaving the form | Some hosts lack the API. Watch the inline explanation. Quitting the page may discard unfinished input. A completed local record has no draft to recover | [#28](https://github.com/dex-ovo-studio/RescueKit/issues/28), [rc.7](rc.7.md) |
| The app asks for another tap after a connected submission | Return to the same application page and reveal the receipt while it is still available. Save it privately before leaving. Do not submit again to retrieve a lost receipt | [rc.7](rc.7.md) |

## 中文速查

- **游客工程报错 1**　先核对导入目录。某次环境检查中游客导入未能完成，原因尚未确认。可以先看离线导览。原生运行情况以实际设备检查为准。
- **导览拒绝构建**　请使用对应版本的原始样例。要换标或接入自有服务，请按原生工程流程构建。
- **记录只在本机**　默认离线演示只留最近一次服务方向，没有向组织提交。线上申请才有私人回执。
- **提交结果不明**　先与接收方核实，不要反复提交。确认未收到后再返回填写，重新阅读并勾选同意。
- **页面中断**　旧环境可能只显示页内提醒。未提交资料离页后不能恢复。在线提交时若切换页面，返回后点按查看本次回执并妥善保存。
- **报告问题**　只提供版本、设备类别、可复现步骤、实际结果与预期。涉及账号或安全问题请走私下报告渠道。
