const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME =
  /^\d{4}-\d{2}-\d{2}[T ]([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.\d+)?)?(?:Z|[+-]([01]\d|2[0-3]):?([0-5]\d))?$/;

export function parseCalendarDate(value: string): Date | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(Number(year), Number(month) - 1, Number(day));
  return formatCalendarDate(date) === value ? date : null;
}

export function formatCalendarDate(date: Date): string {
  if (!Number.isFinite(date.getTime()))
    throw new Error("Invalid calendar date");
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function calendarDayDelta(
  before: Date | null,
  after: Date | null,
): number {
  if (
    !before ||
    !after ||
    !Number.isFinite(before.getTime()) ||
    !Number.isFinite(after.getTime())
  ) {
    throw new Error("Invalid calendar drop date");
  }
  const ordinal = (date: Date): number => {
    const utc = new Date(0);
    utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    utc.setUTCHours(0, 0, 0, 0);
    return utc.getTime() / DAY_MS;
  };
  return ordinal(after) - ordinal(before);
}

export function exclusiveEndDate(start: Date, end?: Date): Date | undefined {
  if (!end || calendarDayDelta(start, end) < 0) return undefined;
  const result = new Date(end);
  result.setDate(result.getDate() + 1);
  return result;
}

export function shiftDateValue(value: unknown, days: number): string {
  if (!Number.isInteger(days)) throw new Error("Invalid calendar day offset");
  if (typeof value !== "string")
    throw new Error("The date property must contain an ISO date or datetime");
  const date = parseCalendarDate(value.slice(0, 10));
  if (!date || (value.length !== 10 && !ISO_DATETIME.test(value))) {
    throw new Error(
      "The date property must contain a valid ISO date or datetime",
    );
  }
  date.setDate(date.getDate() + days);
  const shifted = formatCalendarDate(date);
  if (!ISO_DATE.test(shifted)) throw new Error("Calendar date is out of range");
  // Retain the exact time, precision, and timezone suffix from the note.
  return shifted + value.slice(10);
}

export interface DateSnapshot {
  start: unknown;
  end: unknown;
}

function propertyKey(
  frontmatter: Record<string, unknown>,
  name: string,
): string {
  const keys = Object.keys(frontmatter).filter(
    (key) => key.toLowerCase() === name.toLowerCase(),
  );
  if (keys.length > 1) throw new Error(`Multiple properties match "${name}"`);
  return keys[0] ?? name;
}

export function snapshotDates(
  frontmatter: Record<string, unknown>,
  startKey: string,
  endKey: string | null,
): DateSnapshot {
  const value = (name: string): unknown => {
    const key = propertyKey(frontmatter, name);
    return Object.prototype.hasOwnProperty.call(frontmatter, key)
      ? frontmatter[key]
      : undefined;
  };
  return { start: value(startKey), end: endKey ? value(endKey) : undefined };
}

export function rescheduleFrontmatter(
  frontmatter: Record<string, unknown>,
  startKey: string,
  endKey: string | null,
  expected: DateSnapshot,
  days: number,
): void {
  if (days === 0) return;
  const current = snapshotDates(frontmatter, startKey, endKey);
  if (current.start !== expected.start || current.end !== expected.end) {
    throw new Error("The dates changed. Refresh the calendar and try again");
  }
  const start = shiftDateValue(current.start, days);
  const end =
    current.end !== undefined && current.end !== null && current.end !== ""
      ? shiftDateValue(current.end, days)
      : undefined;
  // Validate both properties before changing either one. Preserve the YAML key casing.
  Object.defineProperty(frontmatter, propertyKey(frontmatter, startKey), {
    value: start,
    enumerable: true,
    writable: true,
    configurable: true,
  });
  if (endKey && end !== undefined) {
    Object.defineProperty(frontmatter, propertyKey(frontmatter, endKey), {
      value: end,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
}
