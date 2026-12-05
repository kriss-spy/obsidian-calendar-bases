import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { setImmediate } from "node:timers/promises";
import { before, test } from "node:test";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Render the real component with host APIs and FullCalendar replaced at their boundaries.
before(async () => {
  const bundle = await build({
    stdin: {
      contents: `
      import React from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      import { CalendarReactView } from './src/CalendarReactView';
      import { AppContext } from './src/context';
      import { getOptions } from '@fullcalendar/react';
      export { notices } from 'obsidian';
      export function setup(overrides) {
        renderToStaticMarkup(React.createElement(AppContext.Provider, {value: {}},
          React.createElement(CalendarReactView, {
            entries: [], weekStartDay: 1, properties: [], editable: true,
            ownerDocument: {body: {}}, calendarHandleRef: {current: null},
            onEntryClick() {}, onEntryContextMenu() {},
            ...overrides,
          })));
        return getOptions();
      }
    `,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    write: false,
    external: ["react", "react/jsx-runtime", "react-dom/server"],
    plugins: [
      {
        name: "host-boundaries",
        setup(builder) {
          builder.onResolve(
            { filter: /^(obsidian|@fullcalendar\/.*)$/ },
            ({ path }) => ({ path, namespace: "host" }),
          );
          builder.onLoad({ filter: /.*/, namespace: "host" }, ({ path }) => ({
            contents:
              path === "obsidian"
                ? "export const notices=[]; export class Notice { constructor(message) { notices.push(message); } }"
                : path === "@fullcalendar/react"
                  ? "let options; export const getOptions=()=>options; export default function Calendar(props) { options=props; return null; }"
                  : "export default {};",
            loader: "js",
          }));
        },
      },
    ],
  });
  const module = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, {
    module,
    exports: module.exports,
    require: createRequire(import.meta.url),
    console,
  });
  host = module.exports as typeof host;
});

interface Drop {
  oldEvent: { start: Date | null };
  event: {
    start: Date | null;
    extendedProps: { entry: { file: { path: string } } };
  };
  revert(): void;
}
interface Options {
  eventDrop(info: Drop): void;
}
let host: {
  setup(overrides: {
    editable?: boolean;
    onEventDrop: (...args: unknown[]) => Promise<void>;
  }): Options;
  notices: string[];
};
function drop(before: Date | null, after: Date | null) {
  let reverted = 0;
  return {
    info: {
      oldEvent: { start: before },
      event: {
        start: after,
        extendedProps: { entry: { file: { path: "event.md" } } },
      },
      revert() {
        reverted++;
      },
    },
    reverts: () => reverted,
  };
}

test("touch long-press does not call the note writer", async () => {
  let writes = 0;
  const options = host.setup({
    onEventDrop: async () => {
      writes++;
    },
  });
  const gesture = drop(new Date(2026, 11, 5), new Date(2026, 11, 5));
  options.eventDrop(gesture.info);
  await setImmediate();
  assert.equal(writes, 0);
  assert.equal(gesture.reverts(), 1);
});

test("invalid drops and disabled dragging do not call the note writer", async () => {
  let writes = 0;
  const options = host.setup({
    onEventDrop: async () => {
      writes++;
    },
  });
  const invalid = drop(new Date(2026, 11, 5), new Date(NaN));
  options.eventDrop(invalid.info);
  const disabled = host.setup({
    editable: false,
    onEventDrop: async () => {
      writes++;
    },
  });
  const gesture = drop(new Date(2026, 11, 5), new Date(2026, 11, 6));
  disabled.eventDrop(gesture.info);
  await setImmediate();
  assert.equal(writes, 0);
  assert.equal(invalid.reverts(), 1);
  assert.equal(gesture.reverts(), 1);
});

test("real day moves write once with the calendar day offset", async () => {
  const writes: unknown[][] = [];
  const options = host.setup({
    onEventDrop: async (...args) => {
      writes.push(args);
    },
  });
  const gesture = drop(new Date(2026, 11, 5), new Date(2026, 11, 7));
  options.eventDrop(gesture.info);
  await setImmediate();
  assert.equal(writes.length, 1);
  assert.equal(writes[0][1], 2);
  assert.equal(gesture.reverts(), 0);
});

test("failed writes revert the visual move and show a notice", async () => {
  const count = host.notices.length;
  const options = host.setup({
    onEventDrop: async () => {
      throw new Error("Read-only note");
    },
  });
  const gesture = drop(new Date(2026, 11, 5), new Date(2026, 11, 6));
  options.eventDrop(gesture.info);
  await setImmediate();
  assert.equal(gesture.reverts(), 1);
  assert.equal(host.notices.length, count + 1);
});

test("a pending write prevents another drag of the same note", async () => {
  let finish: (() => void) | undefined;
  let writes = 0;
  const options = host.setup({
    onEventDrop: async () => {
      writes++;
      await new Promise<void>((resolve) => {
        finish = resolve;
      });
    },
  });
  const first = drop(new Date(2026, 11, 5), new Date(2026, 11, 6));
  const second = drop(new Date(2026, 11, 6), new Date(2026, 11, 7));
  options.eventDrop(first.info);
  options.eventDrop(second.info);
  assert.equal(writes, 1);
  assert.equal(second.reverts(), 1);
  finish?.();
  await setImmediate();
});
