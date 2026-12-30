# Mini 0.2.0-rc.10 · Search guidance

[Downloads and setup](README.md) · [Issue #50](https://github.com/dex-ovo-studio/RescueKit/issues/50)

## What changed

A visitor searching for help could previously see only an empty list and a reset button. If a story matched, application buttons could appear alongside it. Both public catalogues now show a local emergency-services instruction for common urgent terms. No phone number is inferred, no call is made and no query is transmitted. The Mini Program cannot receive a request for emergency help.

| Try in a populated event or news list | Expected result |
| --- | --- |
| Search for `求救` or `救命` | Emergency guidance appears above the results. Application and status buttons disappear even if a story matches. |
| Search for `急救课报名` with a matching course | The course remains a normal result. |
| Search for `查进度` without a matching story | An offline build links to the local record. A connected build uses the configured status label and explains receipt lookup. |
| Search for `入队` without a matching story | The application action appears if intake is enabled. An offline build explains where the example stays. |
| Clear the query | The original results and configured actions return. |

These are keyword hints. They cannot recognize every way of asking for help. Every nonempty search retains an instruction to contact local emergency services, including ordinary matches and no-result pages. Common descriptions of immediate danger take precedence even when the same query mentions registration. Urgent guidance remains available when intake is disabled. Ordinary application hints follow the intake switch. A disabled or empty feed has no search field.

The offline tour uses three new fixed examples. Follow Next from the activity and news details, or select a filtered result and press Escape to return to it. The tour accepts no free text.

## Verification

Three catalogue regression cases failed against the previous public implementation. A follow-up check found that a registration hotline could mask a second, urgent hotline in the same search. The fix ignores only individual administrative phrases. Both word orders now show emergency guidance. All seven catalogue tests passed after the change. Tests cover matching articles, pagination, clearing, mixed terms, ordinary course registration, disabled modules and offline versus connected labels.

| Check | Result |
| --- | --- |
| Node 24.22.3 and pnpm 11.25.0 on Windows | All 78 tests passed on the branch based on `4a2ea6f`. |
| WCC and WCSC | Four pages compiled. Chromium rendered the compiled tree at seven widths, including 280 px. All 144 appearance and inset checks passed. |
| Offline tour in Chrome and Edge | Each ran 26 examples across 10 viewport sizes, two themes and two type scales. All 1,040 layouts and six sample guards passed without external requests. |
| Website, optional media, rebranding, historical example and audit | All passed. |

The release uses the existing fictional sample, licenses and media. No changes to configuration, storage, dependencies, server APIs or deployment are required. Native import, real device behavior, screen readers and platform privacy checks remain open under [#6](https://github.com/dex-ovo-studio/RescueKit/issues/6).
