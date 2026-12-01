import { useCallback, useEffect, useRef, useState } from "react";
import {
  getMyNotifications,
  markAllMyNotificationsRead,
  markMyNotificationRead,
} from "../services/notificationService.js";

const emittedNotificationIds = new Set();

export default function useNotificationFeed(enabled = true) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(enabled);
  const inFlight = useRef(false);
  const refreshQueued = useRef(false);
  const refreshTimer = useRef(null);
  const refreshRef = useRef(null);
  const seenIds = useRef(null);
  const notificationsRef = useRef([]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    if (inFlight.current) {
      refreshQueued.current = true;
      return;
    }
    inFlight.current = true;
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
    } finally {
      inFlight.current = false;
      if (refreshQueued.current && refreshRef.current) {
        refreshQueued.current = false;
        refreshTimer.current = window.setTimeout(() => {
          refreshTimer.current = null;
          if (refreshRef.current) void refreshRef.current();
        }, 0);
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    refreshRef.current = refresh;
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
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("lg-notification-read", handleNotificationRead);
    window.addEventListener("lg-notifications-read-all", handleAllNotificationsRead);
    window.addEventListener("lg-order-updated", refresh);
    const initialTimer = window.setTimeout(() => { void refresh(); }, 0);
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
      if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current);
      refreshRef.current = null;
      window.removeEventListener("lg-notification-read", handleNotificationRead);
      window.removeEventListener("lg-notifications-read-all", handleAllNotificationsRead);
      window.removeEventListener("lg-order-updated", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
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
