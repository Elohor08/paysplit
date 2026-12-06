import { useRef } from "react";
import { Copy, Loader2 } from "lucide-react";
import { copyText } from "../../utils/clipboard";
import { formatMemberSince } from "../../utils/profileData";

export default function ProfileCard({ name, tier, accountId, memberSince, image, uploading, onPick, onRemove }) {
  const input = useRef(null);
  const initial = (name || "?").charAt(0).toUpperCase();

  return (
    <section className="rounded-3xl bg-gradient-to-b from-brand-50 to-white p-5">
      <div className="flex items-center gap-4">
        {image ? (
          <img src={image} alt="" className="h-[76px] w-[76px] shrink-0 rounded-full object-cover ring-2 ring-white" />
        ) : (
          <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full bg-brand-50 text-2xl font-medium text-brand-600 ring-2 ring-white">
            {initial}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-2xl text-ink">{name}</h2>
          <p className="text-sm text-muted">{tier}</p>
        </div>
      </div>

      <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Account ID:</dt>
          <dd className="flex items-center gap-2 font-medium text-ink">
            {accountId ?? "—"}
            {accountId && (
              <button type="button" aria-label="Copy account ID" onClick={() => copyText(accountId, "Account ID copied")}>
                <Copy className="h-4 w-4" />
              </button>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Member since:</dt>
          <dd className="font-medium text-ink">{memberSince ? formatMemberSince(memberSince) : "—"}</dd>
        </div>
      </dl>

      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => input.current?.click()}
        className="mt-5 flex h-[60px] w-full items-center justify-center gap-2 rounded-xl border border-brand-500 bg-white text-brand-500 hover:bg-brand-50 disabled:opacity-60"
      >
        {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
        Change profile photo
      </button>
      {image && !uploading && (
        <button type="button" onClick={onRemove} className="mt-3 w-full text-center text-sm text-muted hover:text-red-600">
          Remove photo
        </button>
      )}
    </section>
  );
}