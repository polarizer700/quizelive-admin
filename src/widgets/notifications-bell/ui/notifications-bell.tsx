import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationKeys,
  type Notification,
} from "@entities/notification";
import { cn } from "@shared/lib/cn";
import { formatDateTime } from "@shared/lib/format";

const query = { limit: 20, offset: 0 };

function badgeText(unread: number) {
  return unread > 9 ? "9+" : String(unread);
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  const notifications = useQuery({
    queryKey: notificationKeys.list(query),
    queryFn: () => listNotifications(query),
    refetchInterval: 30_000,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  };

  const readOne = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: invalidate,
  });

  const readAll = useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: invalidate,
  });

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function openNotification(notification: Notification) {
    if (!notification.read_at) readOne.mutate(notification.id);
    setOpen(false);
    if (notification.link) router.history.push(notification.link);
  }

  const unread = notifications.data?.unread ?? 0;

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={unread > 0 ? `Уведомления, непрочитанных: ${unread}` : "Уведомления"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative grid size-9 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
      >
        <Bell size={18} />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-4 text-white">
            {badgeText(unread)}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 flex w-96 max-w-[90vw] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg"
        >
          <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
            <p className="text-sm font-semibold text-ink">Уведомления</p>
            {unread > 0 ? (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-orange-600"
                onClick={() => readAll.mutate()}
              >
                <CheckCheck size={14} />
                Прочитать все
              </button>
            ) : null}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.isLoading ? <p className="px-4 py-6 text-sm text-stone-500">Загрузка…</p> : null}
            {notifications.data?.items.length === 0 ? (
              <p className="px-4 py-6 text-sm text-stone-500">Пока нет уведомлений.</p>
            ) : null}
            {notifications.data?.items.map((notification) => (
              <button
                key={notification.id}
                type="button"
                onClick={() => openNotification(notification)}
                className={cn(
                  "flex w-full items-start gap-3 border-b border-stone-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-stone-50",
                  !notification.read_at && "bg-orange-50/40",
                )}
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    notification.read_at ? "bg-transparent" : "bg-orange-600",
                  )}
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{notification.title}</span>
                  {notification.body ? (
                    <span className="mt-0.5 block text-xs leading-5 text-stone-600">{notification.body}</span>
                  ) : null}
                  <span className="mt-1 block text-xs text-stone-400">{formatDateTime(notification.created_at)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
