import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Toggle from "./Toggle";
import { userService } from "../../services/userService";
import getErrorMessage from "../../utils/getErrorMessage";
import { mergePrefs, normalizePrefs } from "../../utils/profileData";

const KEY = ["notification-prefs"];

const TABS = [
  { key: "push", label: "Push Notifications" },
  { key: "sms", label: "SMS Alerts" },
  { key: "email", label: "Email Notifications" },
];

const ITEMS = [
  { key: "salaryReceived", label: "Salary received", hint: "When your salary lands in your account" },
  { key: "splitCompleted", label: "Split completed", hint: "When a salary split finishes running" },
  { key: "transferUpdates", label: "Transfer updates", hint: "Status changes on transfers to beneficiaries" },
  { key: "accountUpdates", label: "Account updates", hint: "Security and verification notices" },
];

export default function NotificationsCard() {
  const queryClient = useQueryClient();
  const [channel, setChannel] = useState("push");

  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async () => normalizePrefs(await userService.getPrefs()),
  });
  const prefs = data ?? normalizePrefs(null);

  // Optimistic: flip the switch now, roll back if the server refuses.
  const save = useMutation({
    mutationFn: userService.savePrefs,
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: KEY });
      const previous = queryClient.getQueryData(KEY);
      queryClient.setQueryData(KEY, (old) => mergePrefs(old ?? normalizePrefs(null), patch));
      return { previous };
    },
    onError: (error, _patch, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(KEY, ctx.previous);
      toast.error(getErrorMessage(error));
    },
  });

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div role="tablist" className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={channel === t.key}
            onClick={() => setChannel(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              channel === t.key ? "bg-brand-50 font-medium text-brand-600" : "text-slate-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {channel !== "email" && (
        <p className="mt-3 text-xs text-muted">
          Only email notifications are delivered right now. Your {channel === "push" ? "push" : "SMS"} choices are saved for later.
        </p>
      )}

      <ul className="mt-4 space-y-4">
        {ITEMS.map((item) => (
          <li key={item.key} className="flex items-center justify-between gap-4">
            <div>
              <p className="text-base text-ink">{item.label}</p>
              <p className="text-xs text-muted">{item.hint}</p>
            </div>
            <Toggle
              label={item.label}
              checked={prefs[channel][item.key]}
              onChange={(value) => save.mutate({ [channel]: { [item.key]: value } })}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}