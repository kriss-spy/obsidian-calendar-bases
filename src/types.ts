import type { BasesEntry } from "obsidian";

export const HOVER_SOURCE = "calendar-bases";

export interface CalendarEntry {
  entry: BasesEntry;
  startDate: Date;
  endDate?: Date;
}
