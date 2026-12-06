"use client";

/**
 * Subscribe dialog (2026-12-04) — opened by the nav's Subscribe button,
 * which had been a dead placeholder since 2026-07. Wraps the existing
 * SubscribeBox form so there is exactly one subscribe implementation;
 * the wine box renders as the dialog card itself.
 *
 * Rendered through a portal so the nav's stacking context can't clip it —
 * into .ih-root, NOT document.body, so the .ih-root-scoped button rules
 * (ih-btn-primary, the button reset) still reach the dialog's contents.
 * Closes on backdrop click and Escape. `open` can only become true after
 * hydration (user click), so the portal never renders during SSR.
 */

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { SubscribeBox } from "./SubscribeBox";

export function SubscribeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const target = document.querySelector(".ih-root") ?? document.body;

  return createPortal(
    <div
      className="ih-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Subscribe to the monthly digest"
      onClick={onClose}
    >
      <div className="ih-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="ih-modal-close"
          aria-label="Close"
          onClick={onClose}
        >
          ×
        </button>
        <SubscribeBox className="ih-modal-subscribe" />
      </div>
    </div>,
    target,
  );
}
