import { getCurrentWindow } from "@tauri-apps/api/window";
import type { MouseEvent } from "react";

export function WindowDragRegion() {
  function startDragging(event: MouseEvent<HTMLDivElement>) {
    if (event.button !== 0 || !("__TAURI_INTERNALS__" in window)) return;

    event.preventDefault();
    void getCurrentWindow().startDragging();
  }

  return (
    <div
      className="window-drag-region"
      data-tauri-drag-region
      aria-hidden="true"
      onMouseDown={startDragging}
    />
  );
}
