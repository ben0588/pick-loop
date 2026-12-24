"use client";

import { useEffect, useId, useRef } from "react";
import {
  attachDialogLightDismissFallback,
  closeDialogWithExit,
  supportsTopLayerExit,
} from "../lib/dialog-utils";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "取消",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const callbacksRef = useRef({ onConfirm, onCancel });
  callbacksRef.current = { onConfirm, onCancel };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.returnValue = "";
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close("");
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const choice = dialog.returnValue;
      dialog.returnValue = "";
      dialog.removeAttribute("data-closing");
      if (choice === "confirm") {
        callbacksRef.current.onConfirm();
      } else {
        callbacksRef.current.onCancel();
      }
    };

    const handleCancel = (event: Event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void closeDialogWithExit(dialog, "");
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    const removeLightDismiss = attachDialogLightDismissFallback(dialog, () => {
      void closeDialogWithExit(dialog, "");
    });

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      removeLightDismiss?.();
    };
  }, []);

  const handleAction = (value: "cancel" | "confirm") => (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!supportsTopLayerExit() && dialogRef.current) {
      event.preventDefault();
      void closeDialogWithExit(dialogRef.current, value);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="confirm-dialog-body">
        <h1 id={titleId}>{title}</h1>
        <p id={descId}>{description}</p>
        <form method="dialog" className="confirm-dialog-actions">
          <button
            type="submit"
            value="cancel"
            autoFocus
            onClick={handleAction("cancel")}
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className={tone === "danger" ? "danger-solid" : "primary-solid"}
            onClick={handleAction("confirm")}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
