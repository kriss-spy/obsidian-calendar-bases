import { Plugin } from "obsidian";
import { CalendarView, CalendarViewType } from "./calendar-view";
import { HOVER_SOURCE } from "./types";

export default class ObsidianCalendarPlugin extends Plugin {
  onload() {
    this.registerHoverLinkSource(HOVER_SOURCE, {
      display: "Calendar Bases",
      defaultMod: false,
    });

    this.registerBasesView(CalendarViewType, {
      name: "Calendar",
      icon: "lucide-calendar",
      factory: (controller, containerEl) =>
        new CalendarView(controller, containerEl),
      options: () => CalendarView.getViewOptions(),
    });
  }
}
