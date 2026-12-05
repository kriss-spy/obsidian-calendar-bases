const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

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
  if (
    !date ||
    (value.length !== 10 &&
      (!ISO_DATETIME.test(value) || !Number.isFinite(Date.parse(value))))
  ) {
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

export function rescheduleFrontmatter(
  frontmatter: Record<string, unknown>,
  startKey: string,
  endKey: string | null,
  expectedStart: Date,
  days: number,
): void {
  if (days === 0) return;
  const currentStart = frontmatter[startKey];
  if (
    typeof currentStart !== "string" ||
    currentStart.slice(0, 10) !== formatCalendarDate(expectedStart)
  ) {
    throw new Error(
      "The start date changed. Refresh the calendar and try again",
    );
  }
  const start = shiftDateValue(currentStart, days);
  const currentEnd = endKey ? frontmatter[endKey] : undefined;
  const end =
    currentEnd !== undefined && currentEnd !== null && currentEnd !== ""
      ? shiftDateValue(currentEnd, days)
      : undefined;
  // Validate both properties before changing either one.
  Object.defineProperty(frontmatter, startKey, {
    value: start,
    enumerable: true,
    writable: true,
    configurable: true,
  });
  if (endKey && end !== undefined) {
    Object.defineProperty(frontmatter, endKey, {
      value: end,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
}
