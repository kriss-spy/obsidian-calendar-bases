// FullCalendar 6 tracks drags on the global document and checks the global HTMLElement.
// Keep dragging disabled in other windows until the library supports those documents.
export function canDragInDocument(ownerDocument: Document): boolean {
  return Object.is(ownerDocument.defaultView, globalThis);
}
