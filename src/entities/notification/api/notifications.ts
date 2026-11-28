import { api, call } from "@shared/api";

import type { components } from "@shared/api/generated/schema";

export type Notification = components["schemas"]["Notification"];
export type NotificationList = components["schemas"]["NotificationList"];

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (query: { limit: number; offset: number }) => [...notificationKeys.all, "list", query] as const,
};

export function listNotifications(query: { limit: number; offset: number }) {
  return call<NotificationList>(() =>
    api.GET("/api/v1/notifications", {
      params: { query: { limit: query.limit, offset: query.offset } },
    }),
  );
}

export function markNotificationRead(notificationId: string) {
  return call<void>(() =>
    api.POST("/api/v1/notifications/{notificationId}/read", {
      params: { path: { notificationId } },
    }),
  );
}

export function markAllNotificationsRead() {
  return call<void>(() => api.POST("/api/v1/notifications/read-all"));
}
