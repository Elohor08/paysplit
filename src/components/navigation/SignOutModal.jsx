import Modal from "../common/Modal";
import Button from "../common/Button";

export default function SignOutModal({ loading, onCancel, onConfirm }) {
  return (
    <Modal bare size="max-w-[360px]" title="Sign out of Paysplit?" onClose={onCancel}>
      <div className="p-5">
        <h2 className="pr-6 text-base font-semibold text-ink">Sign out of Paysplit?</h2>
        <p className="mt-1 text-xs text-muted">
          If you sign out you'll need to sign in again to access your account.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button loading={loading} onClick={onConfirm}>
            Sign out
          </Button>
        </div>
      </div>
    </Modal>
  );
}