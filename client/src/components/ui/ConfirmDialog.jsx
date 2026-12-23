import { AlertTriangle } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      closeOnOverlay={!loading}
      title={title}
      size="sm"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={
            variant === "danger"
              ? "shrink-0 rounded-lg bg-danger/10 p-2 text-danger"
              : "shrink-0 rounded-lg bg-warning/10 p-2 text-warning"
          }
        >
          <AlertTriangle size={20} />
        </div>
        <p className="text-sm leading-relaxed text-muted">
          {message}
        </p>
      </div>
    </Modal>
  );
}
