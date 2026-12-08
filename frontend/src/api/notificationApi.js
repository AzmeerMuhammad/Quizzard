import api, { USE_MOCK } from "./client";
import { mockExtra } from "./mock/mockExtras";
export const getNotifications = async (unread = false) =>
  USE_MOCK
    ? mockExtra("notifications", { unread })
    : (await api.get("/notifications/", { params: { unread } })).data;
export const getUnreadCount = async () =>
  USE_MOCK
    ? mockExtra("unread")
    : (await api.get("/notifications/unread-count/")).data;
export const markRead = async (id) =>
  USE_MOCK
    ? mockExtra("read", { id })
    : (await api.post(`/notifications/${id}/read/`)).data;
export const markAllRead = async () =>
  USE_MOCK
    ? mockExtra("readAll")
    : (await api.post("/notifications/read-all/")).data;
