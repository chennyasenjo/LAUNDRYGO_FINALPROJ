import { useCallback, useEffect, useRef, useState } from "react";
import {
  getMyNotifications,
  markAllMyNotificationsRead,
  markMyNotificationRead,
} from "../services/notificationService.js";
import useLiveRefresh from "./useLiveRefresh.js";

const emittedNotificationIds = new Set();

export default function useNotificationFeed(enabled = true) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(enabled);
  const seenIds = useRef(null);
  const notificationsRef = useRef([]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const result = await getMyNotifications();
      const nextNotifications = result.notifications || [];
      if (seenIds.current === null) {
        seenIds.current = new Set(nextNotifications.map(item => item.id));
      } else {
        const nextIds = new Set(nextNotifications.map(item => item.id));
        nextNotifications
          .filter(item => !seenIds.current.has(item.id) && !emittedNotificationIds.has(item.id))
          .forEach(item => {
            emittedNotificationIds.add(item.id);
            window.dispatchEvent(new CustomEvent("lg-notification-arrived", { detail: item }));
          });
        seenIds.current = nextIds;
      }
      notificationsRef.current = nextNotifications;
      setNotifications(nextNotifications);
      setUnreadCount(Number(result.unreadCount || 0));
      setError("");
      setLoading(false);
    } catch (requestError) {
      setError(requestError.message || "Notifications could not be loaded.");
      setLoading(false);
    }
  }, [enabled]);
  useLiveRefresh(refresh, { enabled, eventNames: ["lg-order-updated"] });

  useEffect(() => {
    if (!enabled) return undefined;
    const handleNotificationRead = event => {
      const id = event.detail?.id;
      const current = notificationsRef.current;
      const notification = current.find(item => item.id === id);
      if (!notification || notification.readAt) return;
      const next = current.map(item => item.id === id
        ? { ...item, readAt: event.detail.readAt }
        : item);
      notificationsRef.current = next;
      setNotifications(next);
      setUnreadCount(count => Math.max(0, count - 1));
      void refresh();
    };
    const handleAllNotificationsRead = () => {
      const readAt = new Date().toISOString();
      const next = notificationsRef.current.map(item => ({ ...item, readAt: item.readAt || readAt }));
      notificationsRef.current = next;
      setNotifications(next);
      setUnreadCount(0);
      void refresh();
    };
    window.addEventListener("lg-notification-read", handleNotificationRead);
    window.addEventListener("lg-notifications-read-all", handleAllNotificationsRead);
    return () => {
      window.removeEventListener("lg-notification-read", handleNotificationRead);
      window.removeEventListener("lg-notifications-read-all", handleAllNotificationsRead);
    };
  }, [enabled, refresh]);

  const markRead = useCallback(async (id) => {
    await markMyNotificationRead(id);
    window.dispatchEvent(new CustomEvent("lg-notification-read", {
      detail: { id, readAt: new Date().toISOString() },
    }));
  }, []);

  const markAllRead = useCallback(async () => {
    await markAllMyNotificationsRead();
    window.dispatchEvent(new Event("lg-notifications-read-all"));
  }, []);

  return { notifications, unreadCount, error, loading, refresh, markRead, markAllRead };
}
