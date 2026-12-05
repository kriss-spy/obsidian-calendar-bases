# Contributing

Use Node.js 22.13 or later and npm. Install the locked dependencies with `npm ci`.

## Check a change

1. Run `npm run check` to lint, test, type-check, and build the plugin.
2. Run `npm audit --audit-level=moderate` to check dependencies.
3. Copy `main.js`, `manifest.json`, and `styles.css` into `test-vault/.obsidian/plugins/calendar-bases/`.
4. Open `test-vault` in Obsidian and enable Calendar Bases.
5. Open `Events.base` and `Embedded Calendar Base.md`.
6. Check navigation, property rendering, note links, context menus before hovering, and page previews.
7. Drag date and datetime notes across days and month boundaries. Check that times and timezone suffixes remain unchanged.
8. Disable **Allow dragging to reschedule** and check that notes cannot move.
9. Reload and unload the plugin. Check that previews and views close without errors.
10. Move the calendar into a popout window. Check that dragging is disabled and that the main-window guidance appears.
11. Move the calendar back to the main window. Check that dragging works again.
12. Repeat the interaction checks on mobile when available.

Use the test vault for edits. Do not test date writes against personal notes.

The date tests run in UTC, America/New_York, and Asia/Shanghai in CI. These tests cover daylight-saving boundaries.
They do not replace mobile and popout interaction checks.

## Create a release

1. Run `npm version patch --no-git-tag-version` to update the package, manifest, and compatibility map.
2. Run `npm run check`.
3. Run `node scripts/check-release.mjs`.
4. Commit the source changes and `package-lock.json`.
5. Create and push a tag that exactly matches `manifest.json`, without a `v` prefix.
6. Review the draft GitHub release and its three assets before publishing.

The release workflow generates GitHub build attestations for the assets.
Do not commit `main.js`, `node_modules/`, or test output.
