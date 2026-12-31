# Reviewing applications on the website

Enable both `features.apply` and `features.admin` in the site configuration. Open the review desk from the website footer. The service checks the configured review key for each request. This screen does not create accounts or grant access to other services.

## Enter and leave

Type the key in the masked field. The eye button reveals it until it is hidden again, submitted, or the page is hidden. A failed read shows a message next to the field. Leaving the desk cancels the browser request and discards the key in the component. A delayed reply cannot show a review notice on another page. Select **退出** before handing the device to someone else.

If the service rejects the review key, the desk clears all loaded rows, resets the filter and focuses the empty key field. Enter a valid key to load a fresh list. If a decision was in progress, check the record again before proceeding. A temporary connection problem during a refresh keeps the current view available.

Keyboard focus moves to the heading on entry and to the empty key field on exit. On small screens, status filters are above the results. The selected filter has a pressed state. Counts refer to the rows loaded in the current visit. Use **加载更早记录** to retrieve another batch. Refresh starts over with the newest batch.

## Confirm a decision

Check the record number and service direction. Select the decision, then confirm the number and result. The server only accepts a decision for a pending record. If confirmation is lost, refresh the list and check the recorded result before proceeding. Leaving the page cannot undo a decision the service has already accepted. The browser does not repeat submissions automatically.

## Local verification

Run `pnpm run build`, then `pnpm run test:browser` with the example configuration. The browser checks use a disposable key, fictional applicants and an in-memory database. They exercise delayed replies after navigation, entry and exit focus, access rejection during entry, refresh and decisions, status filters, a lost confirmation and a read-only refresh at both 320 and 1366 pixels. No live applications or external accounts are required.
