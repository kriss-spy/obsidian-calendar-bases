# Changelog

## 0.2.9

- Preserve datetime text, precision, and timezone suffixes when rescheduling notes.
- Ignore zero-distance drops, including touch long-press artifacts.
- Reject invalid dates and validate both range endpoints before writing.
- Reject writes when either source date changed after the calendar loaded.
- Preserve YAML property casing and reject ambiguous duplicate names.
- Validate datetime fields without engine-dependent parsing.
- Add **Allow dragging to reschedule** to each calendar view.
- Register calendar previews through Obsidian's public hover API with a dedicated source ID.
- Use public date methods instead of private DateValue fields.
- Handle context menus through React without requiring a prior hover.
- Refresh document ownership when a calendar changes windows. Disable dragging in popouts because FullCalendar 6 uses main-window drag listeners.
- Add `data-property` attributes to event titles and additional properties.
- Update React, FullCalendar 6, esbuild, and ESLint dependencies.
- Use a single npm lockfile and Node-compatible version tooling.
- Add strict TypeScript checks, date regression tests, CI, and release attestations.

This fork starts from upstream 0.2.8 (`eeeed208d6a05f0bb8204296e759c02de9b19b42`).
The community directory scorecard describes the upstream release. Its score does not automatically apply to this fork.
