import Modal from "./Modal";
import Button from "./Button";

export default function ConfirmModal({ title, message, confirmLabel = "Confirm", loading, onCancel, onConfirm }) {
  return (
    <Modal bare size="max-w-[380px]" title={title} onClose={onCancel}>
      <div className="p-5">
        <h2 className="pr-6 text-base font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-xs text-muted">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button loading={loading} onClick={onConfirm} className="!bg-red-600 hover:!bg-red-700">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}