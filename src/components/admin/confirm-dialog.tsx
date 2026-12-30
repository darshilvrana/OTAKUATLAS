"use client";

import { useState } from "react";
import { DestructiveButton, OutlineButton, PrimaryButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlay";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  isLoading = false,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const loading = isLoading || busy;

  async function handleConfirm() {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <OutlineButton onClick={onClose} disabled={loading}>
            Cancel
          </OutlineButton>
          {destructive ? (
            <DestructiveButton onClick={handleConfirm} isLoading={loading}>
              {confirmLabel}
            </DestructiveButton>
          ) : (
            <PrimaryButton onClick={handleConfirm} isLoading={loading}>
              {confirmLabel}
            </PrimaryButton>
          )}
        </>
      }
    >
      <p className="text-sm text-text-secondary">
        This action will be recorded in the append-only admin audit log.
      </p>
    </Dialog>
  );
}
