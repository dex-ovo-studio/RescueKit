# Changelog

## Unreleased

- The local demo now checks for an incomplete website build before displaying a URL. It explains how to rebuild from source or extract the prebuilt archive.

- The website [review desk](docs/website/review-desk.md) returns to the empty key field when access expires. Reopening the desk starts with a fresh list and the default filter.

- The [website review desk](docs/website/review-desk.md) keeps late replies off public pages, restores keyboard focus on entry and exit, and identifies the current status filter. A missing decision confirmation now prompts a list refresh before further decisions.

- Linked the GitHub Sponsor button and both READMEs to D.E.X Studio on Afdian. The README footers now show the QR code and a direct link for mobile users. No payment code runs in either client.

- Updated the website and historical example bundler to esbuild 0.28.2. The runtime dependencies are unchanged.

- The website now pairs a team masthead with a responsive service bar for the team profile, volunteering, receipt lookup and enquiries. The sample uses two fictional training scenes. [Website stills](docs/customization/README.md) can be replaced independently of the Mini Program.

- Website receipt lookup keeps feedback next to the field, distinguishes missing records from service outages and cancels unfinished lookups when the visitor leaves.

- Browser Back now returns keyboard focus to the website footer link that opened the [thank-you note](docs/website/acknowledgments.md) or the review desk. The next Tab after opening either page reaches its first control.
- The [website title](docs/customization/README.md) uses the configured name before scripts load, including names containing special characters. Browser Back now returns keyboard focus to the header link that opened an application or receipt lookup, or to the menu button on small screens.
- [Website applications](docs/customization/README.md#applicant-pages) now stay locked during submission, even across section changes in the same tab. A late receipt waits for the applicant to reveal it. Browser Back restores focus to the home button or recruitment link that opened the form or lookup.
- The website now distinguishes [first applications and receipt lookup](docs/customization/README.md#applicant-pages). Visitors can read recruitment guidance while filling out the form and clear a lookup on a shared screen. Both pages keep a light appearance when the system prefers dark colors.
- The website can now show an optional [thank-you note and project directory](docs/website/acknowledgments.md). Public aliases load when a visitor opens a roster. Existing sites and Mini Programs need no configuration changes.
- Website tabs now identify the current section. Returning from a full notice or event restores the appropriate section or home title.
- Website headlines now open the [full notice or event](docs/customization/README.md#read-and-share-an-entry) in one step. Browser Back restores focus to the headline or list summary used to open it.
- Website notices and events have shareable reading pages. Visitors can still expand entries in place. The return arrow reopens the matching entry and focuses its summary.
- Website announcements and events now share the available width when one feed is disabled. Keyboard navigation lands on the section heading. [Recruitment](docs/customization/README.md) gives applicants direct links to both the form and receipt lookup, with clearer steps on phones and desktops.
- Website applications now keep the form visible when a response is lost or incomplete. Visitors can check with the organization before returning to the form. An explicit rejection still allows immediate correction.

## Website 0.2.0-rc.2

- Improved the contrast of the team name and location on the home page. Still images and optional video share the same shading so the labels stay readable during playback and fallback.
- Added rendered contrast checks at the phone and desktop breakpoint, including bright video, reduced motion, data saving and failed playback. [Run the demo and review the checks](docs/website/rc.2.md)

## Website 0.2.0-rc.1

- The website now links to the first notice and event below the hero. Each link opens its own item and moves keyboard focus to its summary. The desktop and mobile menus also offer receipt lookup when applications are enabled.
- The website hero now uses the configured application and status labels. The rebrand tests exercise both buttons and their destinations with intake enabled.
- Keyboard users can jump directly to the current page content. The mobile menu closes on Escape or when focus leaves, keeping the next control visible.
- The website can play an optional local background film with a separate portrait crop. Visitors can pause it, and the original cover stays available for reduced motion, data saving and playback errors. Existing configurations and the Mini Program need no changes. [Setup](docs/customization/README.md)
- [Try the website and review the checks](docs/website/rc.1.md)

## Mini 0.2.0-rc.14

- Events and News show urgent guidance for more reports of danger during a course. A routine enquiry keeps ordinary catalogue actions and the safety reminder. The offline tour demonstrates both situations.
- The generated Mini Program now requests on-demand component loading. The four page routes stay the same. [Issue #62](https://github.com/dex-ovo-studio/RescueKit/issues/62) · [Report](docs/mini/rc.14.md)

## Mini 0.2.0-rc.13

- Unmatched searches for personal hours, service records and proof now explain what the public catalogue can find. Application and enrollment shortcuts are hidden for those requests.
- The offline tour demonstrates the message and how to reset the filter. Matching articles and emergency guidance keep their existing behavior. [Issue #60](https://github.com/dex-ovo-studio/RescueKit/issues/60) · [Report](docs/mini/rc.13.md)

## Mini 0.2.0-rc.12

- Searches for prevention courses keep matching articles and ordinary actions. When no course matches, the Mini Program points visitors to activity instructions and the optional contact entry.
- A separate report of immediate danger in the same query still takes priority. The offline tour includes a course example after the emergency guidance. [Report](docs/mini/rc.12.md)

## Mini 0.2.0-rc.11

- The personal page now requires the current confirmation to clear a local record. A changed record is reloaded for review. Leaving the page invalidates pending confirmations and suppresses delayed inputs and lookup results.
- A complete event date is compared to both month and day, so a January search no longer picks up November by accident. The tour checks the result of clearing a sample record. [Test report](docs/mini/rc.11.md)

## Mini 0.2.0-rc.10

- Common urgent queries in Mini Program event and news lists now show how to reach local emergency services. Matching articles remain available. The application buttons stay hidden until the visitor changes or clears the urgent query.
- Searches with no matching story can lead to an enabled application or status action. Offline builds show local records. The [offline tour](docs/mini/rc.10.md) adds three examples and restores keyboard focus when visitors return from a result.

## Mini 0.2.0-rc.9

- The Mini Program form shows the number of passing checks and the next item to review. Four passing checks still require a deliberate save or submit. A change to a field or consent immediately updates the summary.
- The offline tour illustrates how the count changes when consent is selected and removed. [Report](docs/mini/rc.9.md)

## Mini 0.2.0-rc.8

- A general contact row on the home page works independently of volunteer intake. The visitor can read and collapse the configured public address without starting a message or losing the selected cover.
- Two new offline scenes cover the contact row on both slides. The native action area now has larger targets. [Report](docs/mini/rc.8.md)

## Mini 0.2.0-rc.7

- A supported WeChat host can warn before the visitor leaves unfinished work. An inline note explains unsaved changes when the API is unavailable. The form keeps no persistent draft.
- Returning to a connected submission after switching away now requires one tap to view the receipt, regardless of when the reply arrives. [Report](docs/mini/rc.7.md)

## Mini 0.2.0-rc.6

- Download a self-contained guide to 21 states of the four Mini Program pages. It uses the fictional sample and accepts no personal input. [Open the guide](docs/mini/README.md)
- The build checks its sample inputs before rendering. Browser tests cover small screens, keyboard navigation, dark mode, larger text and the license panel. [Report](docs/mini/rc.6.md)

## Mini 0.2.0-rc.5

- Repeated taps now wait for the current navigation to finish. A failed transition shows a retry prompt. Completed forms can return to the existing record page.
- A returning volunteer keeps the selected direction on an unfinished form and confirms again before a new submission. [Report](docs/mini/rc.5.md)

## Mini 0.2.0-rc.4

- The Mini Program follows system appearance and rechecks the host text-size setting on return. Primary buttons keep the selected brand fill with a readable foreground. Inline accents are adjusted for contrast.
- Added compiled checks for landscape safe areas, larger text, focus and dark form fields. [Report](docs/mini/rc.4.md)

## Mini 0.2.0-rc.3

- The home page previews up to three activities. Open the full agenda or notice list to search locally and browse more entries without losing your place on return.
- Missing content, disabled sections, empty feeds and searches with no matches have separate states. [Report](docs/mini/rc.3.md)

## Mini 0.2.0-rc.2

- The form shows individual corrections and keeps an uncertain submission locked until the volunteer checks with the organization and explicitly returns to editing.
- Local record removal now asks for confirmation. Connected results can be hidden without removing local records. A receipt arriving in the background needs a separate tap to reveal.
- [Reproduction and verification](docs/mini/rc.2.md)

## Mini 0.2.0-rc.1

- A returning volunteer can reach status lookup directly from home or a detail page. The offline build labels this action as a device record. Intake controls follow the shared feature flag.
- Added a story switch for people who do not swipe, an event agenda with dates, and compiled-view checks at seven widths. See [Mini release notes](docs/mini/README.md).

## Unreleased

- The offline Mini Program now explains how to recover from local storage errors. If clearing a record fails, it stays visible so the user can try again.
- Preserved the early recruitment website and public Mini Program home as independently buildable, offline source examples. The default deployments are unchanged.
- Fixed Mini Program navigation from stale or disabled actions. The featured event keeps its own route when its ID is `team`, without reusing the first slide's display key.

## 0.1.0-rc.1 · pre-release

- Adapted two early volunteer-service interfaces into a separately maintained website and native WeChat Mini Program.
- Added shared branding, public notices, an event calendar and an optional expression-of-interest flow.
- Added a loopback Node.js service, SQLite persistence, receipt-based status lookup and a single-reviewer queue.
- Added offline Mini Program mode, validation, regression checks, screenshot evidence and redistribution notices.
- Added regression coverage for custom branding, empty feeds and information-only installations.
