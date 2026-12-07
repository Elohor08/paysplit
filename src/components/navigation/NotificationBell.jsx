import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";

import { notificationService } from "../../services/notificationService";
import { formatDateTime, normalizeNotifications, unreadCountOf } from "../../utils/dashboardData";
import getErrorMessage from "../../utils/getErrorMessage";

const iconBtn =
  "relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink hover:bg-slate-50";

// Header bell: unread badge, the latest notifications, mark one or all as read.
export default function NotificationBell() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const feedQ = useQuery({
    queryKey: ["notifications", "bell"],
    queryFn: () => notificationService.list({ limit: 10 }),
    refetchInterval: 60_000,
  });
  const items = normalizeNotifications(feedQ.data);
  const unread = unreadCountOf(feedQ.data);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Refreshes the bell and the dashboard banner, which share the "notifications" key.
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
  const markRead = useMutation({ mutationFn: notificationService.markRead, onSuccess: refresh });
  const markAll = useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: refresh,
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={iconBtn}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[52px] z-40 w-[min(92vw,360px)] rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-medium text-ink">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
                className="flex items-center gap-1 text-xs text-brand-500 hover:underline disabled:opacity-60"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all as read
              </button>
            )}
          </div>

          <ul className="max-h-[60vh] overflow-y-auto">
            {feedQ.isLoading && <li className="px-4 py-8 text-center text-sm text-muted">Loading…</li>}
            {feedQ.isError && (
              <li className="px-4 py-8 text-center text-sm text-red-600">{getErrorMessage(feedQ.error)}</li>
            )}
            {feedQ.isSuccess && items.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-muted">You're all caught up</li>
            )}
            {items.map((n) => (
              <li key={n.id ?? n.message} className="border-b border-line last:border-0">
                <button
                  type="button"
                  onClick={() => !n.read && n.id && markRead.mutate(n.id)}
                  className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50 ${n.read ? "" : "bg-brand-50/40"}`}
                >
                  <span
                    aria-hidden
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-brand-500"}`}
                  />
                  <span className="min-w-0">
                    {n.title && <span className="block text-sm font-medium text-ink">{n.title}</span>}
                    <span className="block text-sm text-ink">{n.message}</span>
                    {n.createdAt && <span className="mt-0.5 block text-xs text-muted">{formatDateTime(n.createdAt)}</span>}
                    {!n.read && <span className="sr-only">Unread. Select to mark as read.</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
