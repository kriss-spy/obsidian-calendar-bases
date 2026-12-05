## Calendar Bases

This is a maintenance fork of [edrickleong/obsidian-calendar-bases](https://github.com/edrickleong/obsidian-calendar-bases). See [changes](CHANGELOG.md) and [contribution instructions](CONTRIBUTING.md).

![](./screenshot.png)

Adds a calendar layout to [Obsidian Bases](https://help.obsidian.md/bases) so you can display notes with dates in an interactive calendar view.

Built with [FullCalendar](https://github.com/fullcalendar/fullcalendar) for a robust and feature-rich calendar experience.

- Dynamically display entries that match your filters on their respective dates.
- Drag and drop events to reschedule them - automatically updates note frontmatter.
- Navigate between months with intuitive controls.
- Support for single-day and multi-day events (with optional end dates).
- Click entries to open them or use context menus for more options.

## Installation

This plugin requires Obsidian v1.10.0 or later to work.

### Install via Community Plugins

The [Community Plugins listing](obsidian://show-plugin?id=calendar-bases) installs the upstream release. Use a published release from this fork with BRAT, or build it locally.

### Install via BRAT

1. Install the [BRAT plugin](obsidian://show-plugin?id=obsidian42-brat) under Community Plugins.
2. Open BRAT settings and click "Add beta plugin".
3. Enter the URL of this repository: `https://github.com/kriss-spy/obsidian-calendar-bases`.
4. Under "Select a version", choose the Latest version.
5. Click "Add plugin".

BRAT requires a published release with `main.js`, `manifest.json`, and `styles.css`. A source checkout or draft release is insufficient.
This fork keeps the `calendar-bases` plugin ID. Install it in place of upstream; both versions share that ID.

### Build locally

Use Node.js 22.13 or later and npm:

```sh
npm ci
npm run check
```

Copy `main.js`, `manifest.json`, and `styles.css` into `<Vault>/.obsidian/plugins/calendar-bases/`, then reload the plugin.


## Documentation

### Date Properties

To display entries on the calendar, configure a start date property in the view configuration menu. The property must contain a valid date string.

```yaml
# Date property examples
startDate: 2025-10-15
startDate: 2025-10-15T10:00:00

# Optional end date for multi-day events
endDate: 2025-10-18
```

Use Obsidian date or datetime properties, or formulas that return dates. For multi-day events, configure both properties. The end date is inclusive.

The calendar displays whole-day entries. Dragging shifts the date while preserving the original time, precision, and timezone suffix.
Writes require ISO date or datetime strings with hours from 00 to 23. Property names are matched without case sensitivity; existing YAML key casing is preserved. Invalid or unsupported values leave both properties unchanged and show an error.
File and formula date properties are read-only. Dragging is disabled in popout windows because FullCalendar tracks mouse events in the main window. Disable **Allow dragging to reschedule** in the view options to prevent accidental changes.

Event titles and additional properties include `data-property` attributes for CSS snippets. The attribute contains the full Bases property ID, such as `note.status`.

## Privacy

The plugin works locally. It does not send notes, dates, or filenames to external services and has no telemetry.
It does not intentionally make network requests. Bundled libraries contain external documentation URLs and generic networking code.
Obsidian may render external content referenced by your note properties.

## Credits

This plugin uses [FullCalendar](https://github.com/fullcalendar/fullcalendar).

## License

This project is licensed under the MIT License.
