import type {
  EventClickArg,
  EventContentArg,
  EventDropArg,
  EventHoveringArg,
} from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import { Notice } from "obsidian";
import type { BasesEntry, BasesPropertyId, HoverParent, Value } from "obsidian";
import React, { useCallback, useEffect, useRef } from "react";
import { calendarDayDelta, exclusiveEndDate } from "./dates";
import type { DateSnapshot } from "./dates";
import { canDragInDocument } from "./documents";
import { useApp } from "./hooks";
import { PropertyValue } from "./PropertyValue";
import { HOVER_SOURCE } from "./types";
import type { CalendarEntry } from "./types";

export interface CalendarHandle {
  updateSize(): void;
}

interface CalendarReactViewProps {
  entries: CalendarEntry[];
  weekStartDay: number;
  properties: BasesPropertyId[];
  onEntryClick: (entry: BasesEntry, isModEvent: boolean) => void;
  onEntryContextMenu: (evt: MouseEvent, entry: BasesEntry) => void;
  onEventDrop: (
    entry: BasesEntry,
    days: number,
    snapshot: DateSnapshot | undefined,
  ) => Promise<void>;
  editable: boolean;
  ownerDocument: Document;
  calendarHandleRef: React.RefObject<CalendarHandle | null>;
}

export const CalendarReactView: React.FC<CalendarReactViewProps> = ({
  entries,
  weekStartDay,
  properties,
  onEntryClick,
  onEntryContextMenu,
  onEventDrop,
  editable,
  ownerDocument,
  calendarHandleRef,
}) => {
  const app = useApp();
  const calendarRef = useRef<FullCalendar>(null);
  const hoverParentRef = useRef<HoverParent>({ hoverPopover: null });
  const pendingDrops = useRef(new Set<string>());
  const dragSupported = canDragInDocument(ownerDocument);

  useEffect(() => {
    calendarHandleRef.current = {
      updateSize: () => calendarRef.current?.getApi().updateSize(),
    };
    const hoverParent = hoverParentRef.current;
    return () => {
      calendarHandleRef.current = null;
      hoverParent.hoverPopover?.unload();
    };
  }, [calendarHandleRef]);

  const events = entries.map((item) => ({
    id: item.entry.file.path,
    title: item.entry.file.basename,
    start: item.startDate,
    end: exclusiveEndDate(item.startDate, item.endDate),
    allDay: true,
    extendedProps: { entry: item.entry, dateSnapshot: item.dateSnapshot },
  }));

  const handleEventClick = useCallback(
    (info: EventClickArg) => {
      const target = info.jsEvent.target;
      // Avoid instanceof checks against the main window's HTMLElement in popouts.
      if (
        target &&
        "closest" in target &&
        typeof target.closest === "function" &&
        target.closest("a.tag, .internal-link, a.external-link, input, button")
      )
        return;
      info.jsEvent.preventDefault();
      onEntryClick(
        info.event.extendedProps.entry as BasesEntry,
        info.jsEvent.ctrlKey || info.jsEvent.metaKey,
      );
    },
    [onEntryClick],
  );

  const handleEventMouseEnter = useCallback(
    (info: EventHoveringArg) => {
      const entry = info.event.extendedProps.entry as BasesEntry;
      app?.workspace.trigger("hover-link", {
        event: info.jsEvent,
        source: HOVER_SOURCE,
        hoverParent: hoverParentRef.current,
        targetEl: info.el,
        linktext: entry.file.path,
        sourcePath: entry.file.path,
      });
    },
    [app],
  );

  const handleEventDrop = useCallback(
    async (info: EventDropArg) => {
      const entry = info.event.extendedProps.entry as BasesEntry;
      const path = entry.file.path;
      const currentDocument = info.el?.ownerDocument ?? ownerDocument;
      if (
        !editable ||
        !canDragInDocument(currentDocument) ||
        pendingDrops.current.has(path)
      ) {
        info.revert();
        return;
      }
      try {
        const days = calendarDayDelta(info.oldEvent.start, info.event.start);
        // Touch long-press can produce a drop without moving to another day.
        if (days === 0) {
          info.revert();
          return;
        }
        pendingDrops.current.add(path);
        await onEventDrop(
          entry,
          days,
          info.event.extendedProps.dateSnapshot as DateSnapshot | undefined,
        );
      } catch (error) {
        info.revert();
        new Notice(
          error instanceof Error
            ? `Could not reschedule note: ${error.message}`
            : "Could not reschedule note",
        );
      } finally {
        pendingDrops.current.delete(path);
      }
    },
    [editable, onEventDrop, ownerDocument],
  );

  const renderEventContent = useCallback(
    (info: EventContentArg) => {
      if (!app) return null;
      const entry = info.event.extendedProps.entry as BasesEntry;
      const values: { propertyId: BasesPropertyId; value: Value }[] = [];
      for (const propertyId of properties) {
        const value = tryGetValue(entry, propertyId);
        if (value?.isTruthy() && value.toString().trim())
          values.push({ propertyId, value });
      }
      const [first, ...remaining] = values;
      return (
        <div
          className="bases-calendar-event-content"
          onContextMenu={(evt) => {
            evt.preventDefault();
            onEntryContextMenu(evt.nativeEvent, entry);
          }}
        >
          <div
            className="bases-calendar-event-title"
            data-property={first?.propertyId}
          >
            {first ? (
              <PropertyValue value={first.value} />
            ) : (
              entry.file.basename
            )}
          </div>
          {remaining.length > 0 && (
            <div className="bases-calendar-event-properties">
              {remaining.map(({ propertyId, value }) => (
                <div
                  key={propertyId}
                  className="bases-calendar-event-property"
                  data-property={propertyId}
                >
                  <span className="bases-calendar-event-property-value">
                    <PropertyValue value={value} />
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    },
    [app, properties, onEntryContextMenu],
  );

  return (
    <>
      {editable && !dragSupported && (
        <div role="status">
          To reschedule notes, move this calendar to the main window.
        </div>
      )}
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        firstDay={weekStartDay}
        headerToolbar={{ left: "", center: "title", right: "prev,today,next" }}
        buttonText={{ today: "Today" }}
        navLinks={false}
        events={events}
        eventContent={renderEventContent}
        eventClick={handleEventClick}
        eventMouseEnter={handleEventMouseEnter}
        eventDrop={(info) => void handleEventDrop(info)}
        height="auto"
        fixedWeekCount={true}
        fixedMirrorParent={ownerDocument.body}
        eventDurationEditable={false}
        editable={editable && dragSupported}
      />
    </>
  );
};

function tryGetValue(entry: BasesEntry, propId: BasesPropertyId): Value | null {
  try {
    return entry.getValue(propId);
  } catch {
    return null;
  }
}
