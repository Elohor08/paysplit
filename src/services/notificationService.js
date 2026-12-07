import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;
// Keep `unreadCount` and pagination next to the list.
const unwrapFeed = (res) => (Array.isArray(res.data?.data) ? res.data : unwrap(res));

export const notificationService = {
  // params: page, limit, unreadOnly
  list: (params) =>
    withFallback(async () => unwrapFeed(await api.get("/notifications", { params })), () => localApi.notifications(params)),

  markRead: (id) =>
    withFallback(
      async () => unwrap(await api.post(`/notifications/${id}/read`)),
      () => localApi.markNotificationRead(id)
    ),

  markAllRead: () =>
    withFallback(async () => unwrap(await api.post("/notifications/read-all")), () => localApi.markAllNotificationsRead()),
};
