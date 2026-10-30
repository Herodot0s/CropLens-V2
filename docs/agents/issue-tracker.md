# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `.scratch/`.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is not a `.scratch/<feature-slug>/spec.md` file but a ticket (kind=spec, a top-level container, not attached to a map and given no parentKey).
- Create implementation tickets with deck_issue_create (kind=spec-ticket, with the spec number in parentKey; numbers and header markers are written by the tool — do not hand-write files under .scratch/<feature-slug>/issues/).
- Claim and update status with deck_issue_patch instead of hand-editing the Status/Assignees lines (see `triage-labels.md` for role strings).
- Comments and conversation history append to the bottom of the file under a `## Comments` heading.

## When a skill says "publish to the issue tracker"

Create a new ticket via deck tools (for specs use `deck_issue_create` with `kind=spec`; for implementation tickets use `deck_issue_create` with `kind=spec-ticket` and `parentKey`; for regular issues or bugs use `kind=issue` or `kind=bug`).

## When a skill says "fetch the relevant ticket"

Read the ticket with `deck_issue_get` or inspect the markdown file at the referenced ticket key/path.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` (the Notes / Decisions-so-far / Fog body), or a top-level map ticket (`kind=map`).
- **Child ticket**: create via `deck_issue_create` (`kind=map-ticket`, `parentKey=<map>`, with label `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, or `wayfinder:task`).
- **Blocking**: managed via `deck_map_link` or `blockedBy` parameters. A ticket is unblocked when all blockers are resolved/closed.
- **Frontier**: scan or call `deck_map_snapshot` (`frontierOnly=true`) for tickets that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: claim and update status with deck_issue_patch instead of hand-editing the Status/Assignees lines, and report with `deck_issue_report` before work.
- **Resolve**: update status with `deck_issue_patch` (`comment=...`, `close=true`), and append context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
