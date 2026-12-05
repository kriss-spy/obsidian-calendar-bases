import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calendarDayDelta,
  exclusiveEndDate,
  formatCalendarDate,
  parseCalendarDate,
  rescheduleFrontmatter,
  shiftDateValue,
  snapshotDates,
} from "../src/dates";

const day = (value: string): Date => {
  const date = parseCalendarDate(value);
  assert.ok(date);
  return date;
};

test("date-only values stay on their local calendar day", () => {
  assert.equal(formatCalendarDate(day("2026-12-05")), "2026-12-05");
  assert.equal(day("2026-12-05").getHours(), 0);
});

test("invalid and overflowing dates are rejected", () => {
  for (const value of [
    "2026-02-29",
    "2026-13-01",
    "2026-04-31",
    "invalid",
    "2026-1-1",
  ]) {
    assert.equal(parseCalendarDate(value), null);
  }
  assert.throws(() => formatCalendarDate(new Date(NaN)));
});

test("leap dates and years below 100 remain valid", () => {
  assert.equal(formatCalendarDate(day("2024-02-29")), "2024-02-29");
  assert.equal(formatCalendarDate(day("0099-01-01")), "0099-01-01");
});

test("inclusive ends become exclusive without mutating the source date", () => {
  const end = day("2026-12-07");
  assert.equal(
    formatCalendarDate(exclusiveEndDate(day("2026-12-05"), end)!),
    "2026-12-08",
  );
  assert.equal(formatCalendarDate(end), "2026-12-07");
  assert.equal(
    formatCalendarDate(exclusiveEndDate(day("2026-12-05"), day("2026-12-05"))!),
    "2026-12-06",
  );
  assert.equal(
    exclusiveEndDate(day("2026-12-05"), day("2026-12-04")),
    undefined,
  );
});

test("zero-distance drops produce zero calendar days", () => {
  assert.equal(calendarDayDelta(day("2026-12-05"), day("2026-12-05")), 0);
});

test("invalid drop dates cannot reach the writer", () => {
  assert.throws(() => calendarDayDelta(null, day("2026-12-05")));
  assert.throws(() => calendarDayDelta(day("2026-12-05"), new Date(NaN)));
});

test("calendar offsets handle both daylight-saving transitions", () => {
  assert.equal(calendarDayDelta(day("2026-03-07"), day("2026-03-09")), 2);
  assert.equal(calendarDayDelta(day("2026-10-31"), day("2026-11-02")), 2);
  assert.equal(shiftDateValue("2026-03-07T10:30:00", 2), "2026-03-09T10:30:00");
});

test("rescheduling preserves exact times, precision, and timezone text", () => {
  for (const suffix of [
    "",
    "T10:30",
    "T10:30:42",
    "T10:30:42.123Z",
    "T23:59:59+08:00",
    "T10:30:00-0500",
    " 10:30:00",
  ]) {
    assert.equal(
      shiftDateValue(`2026-12-31${suffix}`, 1),
      `2027-01-01${suffix}`,
    );
  }
});

test("rescheduling supports backward and leap-year moves", () => {
  assert.equal(shiftDateValue("2024-03-01", -1), "2024-02-29");
});

test("invalid source values and offsets cannot corrupt frontmatter", () => {
  for (const value of [
    undefined,
    null,
    42,
    "NaN-NaN-NaN",
    "2026-02-30T10:00",
    "2026-12-05T99:99",
    "December 5, 2026",
  ]) {
    assert.throws(() => shiftDateValue(value, 1));
  }
  assert.throws(() => shiftDateValue("2026-12-05", NaN));
  assert.throws(() => shiftDateValue("2026-12-05", 0.5));
});

test("a zero-distance drop leaves datetime properties untouched", () => {
  const data = { start: "2026-12-05T10:30:42.123+08:00" };
  rescheduleFrontmatter(
    data,
    "start",
    null,
    snapshotDates(data, "start", null),
    0,
  );
  assert.deepEqual(data, { start: "2026-12-05T10:30:42.123+08:00" });
});

test("moving a range preserves both times and unrelated fields", () => {
  const data = {
    start: "2026-12-05T10:00",
    end: "2026-12-07T18:00",
    title: "Meeting",
  };
  rescheduleFrontmatter(
    data,
    "start",
    "end",
    snapshotDates(data, "start", "end"),
    2,
  );
  assert.deepEqual(data, {
    start: "2026-12-07T10:00",
    end: "2026-12-09T18:00",
    title: "Meeting",
  });
});

test("invalid ends prevent partial writes", () => {
  const data = { start: "2026-12-05", end: "invalid" };
  assert.throws(() =>
    rescheduleFrontmatter(
      data,
      "start",
      "end",
      snapshotDates(data, "start", "end"),
      1,
    ),
  );
  assert.deepEqual(data, { start: "2026-12-05", end: "invalid" });
});

test("missing ends stay missing and matching start/end keys shift once", () => {
  const data: Record<string, unknown> = { start: "2026-12-05" };
  rescheduleFrontmatter(
    data,
    "start",
    "end",
    snapshotDates(data, "start", "end"),
    1,
  );
  assert.deepEqual(data, { start: "2026-12-06" });
  rescheduleFrontmatter(
    data,
    "start",
    "start",
    snapshotDates(data, "start", "start"),
    1,
  );
  assert.deepEqual(data, { start: "2026-12-07" });
});

test("stale calendar entries cannot overwrite a newer date", () => {
  const data = { start: "2026-12-06" };
  assert.throws(() =>
    rescheduleFrontmatter(
      data,
      "start",
      null,
      { start: "2026-12-05", end: undefined },
      2,
    ),
  );
  assert.equal(data.start, "2026-12-06");
});

test("property names cannot change the frontmatter prototype", () => {
  const data = JSON.parse('{"__proto__":"2026-12-05"}') as Record<
    string,
    unknown
  >;
  rescheduleFrontmatter(
    data,
    "__proto__",
    null,
    snapshotDates(data, "__proto__", null),
    1,
  );
  assert.equal(data.__proto__, "2026-12-06");
  assert.equal(Object.getPrototypeOf(data), Object.prototype);
});

test("datetime validation does not depend on Date.parse fallbacks", () => {
  const original = Date.parse;
  Date.parse = () => {
    throw new Error("Engine-specific parsing must not run");
  };
  try {
    assert.equal(
      shiftDateValue("2026-12-05 10:30:00", 1),
      "2026-12-06 10:30:00",
    );
    assert.equal(
      shiftDateValue("2026-12-05T10:30:00-0500", 1),
      "2026-12-06T10:30:00-0500",
    );
  } finally {
    Date.parse = original;
  }
});

test("invalid clock and offset ranges are rejected consistently", () => {
  for (const suffix of [
    "T24:00:00",
    "T24:01:00",
    "T23:60:00",
    "T23:59:60",
    "T10:00+24:00",
    "T10:00-0060",
  ]) {
    assert.throws(() => shiftDateValue("2026-12-05" + suffix, 1));
  }
});

test("case-insensitive properties shift together without renaming YAML keys", () => {
  const data = { StartDate: "2026-12-05", EndDate: "2026-12-07" };
  const expected = snapshotDates(data, "startDate", "endDate");
  rescheduleFrontmatter(data, "startDate", "endDate", expected, 4);
  assert.deepEqual(data, { StartDate: "2026-12-09", EndDate: "2026-12-11" });
});

test("duplicate case variants are rejected before writing", () => {
  const data = { start: "2026-12-05", End: "2026-12-07", end: "2026-12-08" };
  assert.throws(() =>
    rescheduleFrontmatter(
      data,
      "start",
      "end",
      { start: "2026-12-05", end: "2026-12-08" },
      1,
    ),
  );
  assert.equal(data.start, "2026-12-05");
});

test("edited, removed, or newly added end dates prevent stale range writes", () => {
  for (const end of [undefined, "2026-12-08", "2026-12-07T19:00"]) {
    const data: Record<string, unknown> = {
      start: "2026-12-05",
      end: "2026-12-07T18:00",
    };
    const expected = snapshotDates(data, "start", "end");
    if (end === undefined) delete data.end;
    else data.end = end;
    const before = { ...data };
    assert.throws(() =>
      rescheduleFrontmatter(data, "start", "end", expected, 1),
    );
    assert.deepEqual(data, before);
  }
  const data: Record<string, unknown> = { start: "2026-12-05" };
  const expected = snapshotDates(data, "start", "end");
  data.end = "2026-12-07";
  assert.throws(() => rescheduleFrontmatter(data, "start", "end", expected, 1));
  assert.equal(data.start, "2026-12-05");
});

test("timezone datetimes use raw snapshots even when their local day differs", () => {
  for (const start of [
    "2026-12-05T23:30:00Z",
    "2026-12-05T01:00:00Z",
    "2026-12-05T00:30:00+08:00",
  ]) {
    const data = { start };
    const expected = snapshotDates(data, "start", null);
    rescheduleFrontmatter(data, "start", null, expected, 1);
    assert.equal(data.start, start.replace("2026-12-05", "2026-12-06"));
  }
});
