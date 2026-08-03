import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Check, Loader2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type NotificationRow = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
};

function normalizeNotification(raw: unknown): NotificationRow | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const id = String(record.id || record._id || "");
  if (!id) return null;

  const recipients = Array.isArray(record.recipients)
    ? record.recipients
    : [];
  const recipient = recipients[0];
  const recipientRead =
    recipient && typeof recipient === "object"
      ? Boolean((recipient as Record<string, unknown>).isRead)
      : false;

  return {
    id,
    title: String(record.title || "Notification"),
    body: String(record.body || ""),
    createdAt: String(record.createdAt || ""),
    isRead: Boolean(record.isRead) || recipientRead,
  };
}

function formatNotificationDate(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data } = await api.get("/notifications?limit=20");
      const rows: unknown[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.notifications)
          ? data.notifications
          : [];
      setNotifications(
        rows
          .map(normalizeNotification)
          .filter((row): row is NotificationRow => Boolean(row))
      );
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setLoadError(false);
      return;
    }

    void loadNotifications();
    const refreshTimer = window.setInterval(() => {
      void loadNotifications();
    }, 60_000);

    return () => window.clearInterval(refreshTimer);
  }, [loadNotifications, user]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications]
  );

  const markRead = async (notification: NotificationRow) => {
    if (notification.isRead || markingId === notification.id) return;

    const previous = notifications;
    setMarkingId(notification.id);
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, isRead: true } : item
      )
    );

    try {
      await api.post(`/notifications/${notification.id}/read`);
    } catch {
      setNotifications(previous);
    } finally {
      setMarkingId(null);
    }
  };

  if (!user) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative size-9 rounded-xl border border-border/70 bg-background/60 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"
          }
          title="Notifications"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full border-2 border-background bg-[#ff6545] px-1 text-[9px] font-bold leading-3 text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden p-0"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-popover-foreground">
              Notifications
            </p>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                : "You are all caught up"}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => void loadNotifications()}
            disabled={loading}
            aria-label="Refresh notifications"
            title="Refresh notifications"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
          </Button>
        </div>

        {loadError ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Notifications are temporarily unavailable.
          </div>
        ) : notifications.length === 0 && !loading ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            No notifications yet.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto p-2">
            {notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                className={cn(
                  "flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-accent",
                  !notification.isRead && "bg-primary/5"
                )}
                onClick={() => void markRead(notification)}
                disabled={markingId === notification.id}
              >
                <span
                  className={cn(
                    "mt-1 size-2 shrink-0 rounded-full bg-muted-foreground/30",
                    !notification.isRead && "bg-[#ff6545]"
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-popover-foreground">
                      {notification.title}
                    </span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {formatNotificationDate(notification.createdAt)}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    {notification.body}
                  </span>
                </span>
                {notification.isRead && (
                  <Check className="mt-1 size-3.5 shrink-0 text-emerald-500" />
                )}
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
