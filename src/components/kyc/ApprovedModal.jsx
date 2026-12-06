import { Check } from "lucide-react";
import Modal from "../common/Modal";
import Button from "../common/Button";

export default function ApprovedModal({ idLabel, onContinue }) {
  return (
    <Modal bare size="max-w-[420px]" title="Identity Approved">
      <div className="relative flex justify-center overflow-hidden pt-10">
        <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 bg-[repeating-conic-gradient(from_0deg,rgba(15,23,42,0.07)_0deg_12deg,transparent_12deg_24deg)] [mask-image:radial-gradient(circle,#000_20%,transparent_70%)]" />
        <div className="relative flex h-[104px] w-[104px] items-center justify-center rounded-full bg-gradient-to-b from-ink to-brand-500 shadow-lg">
          <Check className="h-11 w-11 text-white" strokeWidth={3} />
        </div>
      </div>

      <div className="px-6 pt-6 text-center">
        <h2 className="text-xl font-medium text-ink">Identity Approved</h2>
        <p className="mt-2 text-sm text-muted">
          Your {idLabel} and liveness check have been authenticated by the provider.
        </p>
      </div>

      <div className="mt-6 border-t border-line p-5">
        <Button onClick={onContinue}>Continue to Setup Checklist</Button>
      </div>
    </Modal>
  );
}