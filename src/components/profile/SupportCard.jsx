import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

const EMAIL = import.meta.env.VITE_SUPPORT_EMAIL;

export default function SupportCard() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <p className="text-sm text-muted">
        Questions about your account? Our support team is available around the clock.
      </p>
      {EMAIL ? (
        <a href={`mailto:${EMAIL}`} className="mt-4 inline-flex items-center gap-1 text-sm text-brand-500 hover:underline">
          Contact support <ArrowRight className="h-4 w-4" />
        </a>
      ) : (
        <button
          type="button"
          onClick={() => toast.info("Support contact details haven't been set up yet.")}
          className="mt-4 inline-flex items-center gap-1 text-sm text-brand-500 hover:underline"
        >
          Contact support <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}