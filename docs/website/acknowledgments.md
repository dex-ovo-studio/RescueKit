# Website acknowledgments

Add a footer link to a thank-you note, a list of projects and a separate roster for each project. The feature is off by default. Static sites and sites running the Node server use the same build. No database migration, account or Mini Program change is needed.

## Enable the page

Create `configs/acknowledgments.local.json` locally. The example uses fictional bylines.

```json
{
  "label": "社区伙伴计划",
  "note": "感谢大家带着地图走遍社区，标出需要补充的路口和地标。",
  "projects": [
    {
      "id": "spring-map",
      "round": "春季",
      "title": "社区读图",
      "aliases": ["Cedar", "Fern", "Maple"]
    },
    {
      "id": "autumn-park",
      "round": "秋季",
      "title": "公园导览",
      "aliases": []
    }
  ]
}
```

Run `pnpm run build:web` and serve the complete website export from the site root. The footer label opens `/#thanks`. The directory lives at `/#thanks/projects`. A direct link such as `/#thanks/project/spring-map` opens one roster. Keep IDs stable across edits. Links to removed projects return to the directory while the feature is enabled.

To check keyboard navigation, focus the footer link and press Enter. The note's heading receives focus. Tab moves to the project list link. Browser Back returns to the same visible footer link. Opening the note from the project list instead keeps Back within the directory.

The directory follows the order in the file. Arrange aliases in the agreed order before building, for example alphabetically by the preferred pronunciation. All entries have equal visual weight. An empty array publishes the project with a short notice that there are no public bylines yet.

## Input limits

Use a regular, UTF-8 JSON file up to 256 KiB with exactly the fields shown. Provide 1–64 projects. Give each a unique ID of 1–48 lowercase ASCII letters, digits or hyphens, beginning with a letter. Other fields use plain, single-line text. Blank strings, control characters and bidirectional formatting overrides are rejected. Length limits count UTF-16 code units.

| Field                  | Limit                         |
| ---------------------- | ----------------------------- |
| Footer label and round | 32 each                       |
| Note                   | 1,200                         |
| Project title          | 96                            |
| Public aliases         | 500 per project, 64 per alias |

## Review before publishing

The local input is ignored by Git. **All fields become public when the site is published.** Include only approved text. Keep contact details, application data, receipts, private identifiers and internal notes out of the file. The feature has no link to the application database.

The web bundle includes the note and project metadata. A roster view fetches `/acknowledgments.json`, a public static asset containing aliases for all published projects. The mini client and shared runtime configuration do not receive this data. If a host has a separate asset allowlist, allow the JSON file when enabled and avoid caching stale bylines.

To remove a byline, edit the input and rebuild. To turn the feature off, move the input outside the project and rebuild. A successful website build without the input removes the generated JSON file and footer link. Replace the previous export including deleted files and invalidate any cached copies before confirming removal.

Run `pnpm run build`, `pnpm run test:browser` and `pnpm run test:brand` to verify the website. The brand test exercises the feature in a temporary project with fictional aliases, then disables it and checks that the previous asset is gone.
