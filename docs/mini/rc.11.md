# Mini 0.2.0-rc.11 · Record confirmation and event dates

[Downloads and setup](README.md) · [Date filters #53](https://github.com/dex-ovo-studio/RescueKit/issues/53) · [Inactive record actions #54](https://github.com/dex-ovo-studio/RescueKit/issues/54)

## Local records

When you choose to clear a demo record, the personal page asks for confirmation. Canceling, leaving the page or reloading the record invalidates that prompt. A later tap must refer to the current confirmation. If the stored value has changed, the page reads it again so you can review the replacement before making another choice.

An unsuccessful read or removal keeps the record. After a removal failure, retry compares the current value again. This comparison keeps a temporary copy in memory and never adds fields to a saved record. Two identical values written while the same confirmation is open cannot be distinguished. The check does not provide a transaction across storage clients.

Connected receipt lookup also stops accepting input on an inactive page. Leaving clears the visible result and invalidates responses in flight. A fresh visit supports a new lookup. No server, configuration, dependency, asset or storage migration is required.

## Calendar searches

Try two events at the same place on January 2 and November 2. A search for `1月2日` and the place now returns the January event only. Both padded and unpadded month/day tokens work with Chinese dates, slashes and hyphens. Other words continue to filter the public event text locally.

## Evidence

- On the previous public baseline the date test found two results instead of one. The fix passed all 24 complete-date examples across four months, the place mismatch and reset.
- Six of 26 focused page and storage tests failed before the lifecycle changes. All 26 then passed using synthetic events and mock storage. The checks cover cancellation, replacement, interrupted reads, retries and late actions.
- The compiled-template tests forward the confirmation identifier from the displayed button. The tour builder checks that its cleared example has no selected record.

## Integrated candidate

The candidate includes [the previous search fixes](https://github.com/dex-ovo-studio/RescueKit/pull/52). All 86 Node tests passed on the integrated revision based on `17c8628`. The website browser and optional media suites, rebranding, historical examples and repository audit passed. WCC/WCSC compiled the four pages, including the current confirmation binding. Tests rendered seven widths and checked 144 appearance and inset combinations. Each of Chrome and Edge completed the 26-scene tour at 1,040 layouts with six sample guards and zero external requests.

Development used Windows, Node 24.22.3 and pnpm 11.25.0. WCC/WCSC compilation and Chromium checks exercise the compiled tree with simulated platform calls. Real device event timing, native import, platform permissions and screen readers remain open under [#6](https://github.com/dex-ovo-studio/RescueKit/issues/6).
