import type { BasesEntry } from "obsidian";
import type { DateSnapshot } from "./dates";

export const HOVER_SOURCE = "calendar-bases";

export interface CalendarEntry {
  entry: BasesEntry;
  startDate: Date;
  endDate?: Date;
  dateSnapshot?: DateSnapshot;
}
