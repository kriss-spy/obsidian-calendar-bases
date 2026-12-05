import type { Value } from "obsidian";
import { useCallback } from "react";
import { useApp } from "./hooks";

export function PropertyValue({ value }: { value: Value }) {
  const app = useApp();
  const elementRef = useCallback(
    (node: HTMLSpanElement | null) => {
      if (!node || !app) return;
      node.replaceChildren();
      value.renderTo(node, app.renderContext);
    },
    [app, value],
  );
  return <span ref={elementRef} />;
}
