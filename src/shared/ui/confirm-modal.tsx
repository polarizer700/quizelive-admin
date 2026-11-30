import { useCallback, useState } from "react";

import { Button } from "./button";
import { Modal } from "./modal";

type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
};

export function useConfirm() {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback((next: ConfirmOptions) => {
    setOptions(next);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  const handleConfirm = useCallback(() => {
    void Promise.resolve(options?.onConfirm()).finally(() => {
      setOpen(false);
    });
  }, [options]);

  function ConfirmModal() {
    return (
      <ConfirmModalBase
        open={open}
        title={options?.title ?? ""}
        description={options?.description}
        confirmLabel={options?.confirmLabel}
        cancelLabel={options?.cancelLabel}
        danger={options?.danger}
        onConfirm={handleConfirm}
        onClose={close}
      />
    );
  }

  return { confirm, ConfirmModal, isOpen: open };
}

export function ConfirmModalBase({
  open,
  title,
  description,
  confirmLabel = "Удалить",
  cancelLabel = "Отмена",
  danger = true,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} description={description} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex justify-end gap-2">
          <Button tone="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button tone={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
