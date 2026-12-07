import api from "./api";
import { unwrap, unwrapPage } from "./unwrap";

export const notificationService = {
  // Newest first, with unreadCount for the bell. params: page, limit, unreadOnly
  list: async (params) => unwrapPage(await api.get("/notifications", { params })),

  markRead: async (id) => unwrap(await api.post(`/notifications/${id}/read`)),

  markAllRead: async () => unwrap(await api.post("/notifications/read-all")),
};
