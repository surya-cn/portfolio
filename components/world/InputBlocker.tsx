"use client";

import { useInputLock } from "@/lib/world/inputLockStore";

/**
 * InputBlocker:
 * Transparent full-screen overlay active during global input locks (e.g. Comms post-send cinematic).
 * Forces cursor: none and intercepts all clicks, mouse events, context menus, and keys so nothing triggers.
 */
export default function InputBlocker() {
  const { isLocked } = useInputLock();

  if (!isLocked) return null;

  return (
    <div
      data-testid="comms-input-blocker"
      role="presentation"
      aria-hidden="true"
      className="fixed inset-0 z-[200] select-none bg-transparent pointer-events-auto"
      style={{ cursor: "none" }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onMouseDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onMouseUp={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onKeyDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onKeyUp={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    />
  );
}
