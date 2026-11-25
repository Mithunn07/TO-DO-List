import React, { createContext, useCallback, useContext, useState } from 'react';
import type { NotificationItem, ToastItem } from '../types';

interface ToastContextValue {
  toasts: ToastItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  browserPermission: NotificationPermission | 'unsupported';
  pushToast: (toast: Omit<ToastItem, 'id'>, logNotification?: boolean, notifType?: NotificationItem['type']) => void;
  dismissToast: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  addDeadlineNotification: (id: string, title: string, message: string) => void;
  requestBrowserPermission: () => Promise<NotificationPermission | 'unsupported'>;
  sendBrowserNotification: (title: string, body: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      toast: Omit<ToastItem, 'id'>,
      logNotification = false,
      notifType: NotificationItem['type'] = 'updated'
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);

      if (logNotification) {
        setNotifications((prev) => [
          {
            id,
            title: toast.title,
            message: toast.message || '',
            timestamp: new Date().toISOString(),
            type: notifType,
            read: false,
          },
          ...prev.slice(0, 29),
        ]);
      }

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const addDeadlineNotification = useCallback((id: string, title: string, message: string) => {
    setNotifications((prev) => {
      if (prev.some((n) => n.id === id)) return prev;
      return [
        {
          id,
          title,
          message,
          timestamp: new Date().toISOString(),
          type: 'deadline',
          read: false,
        },
        ...prev.slice(0, 29),
      ];
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const requestBrowserPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermission('unsupported');
      return 'unsupported';
    }
    const perm = await Notification.requestPermission();
    setBrowserPermission(perm);
    return perm;
  }, []);

  const sendBrowserNotification = useCallback(
    (title: string, body: string) => {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, { body });
        } catch {
          // ignore sandboxed notification errors
        }
      }
    },
    []
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <ToastContext.Provider
      value={{
        toasts,
        notifications,
        unreadCount,
        browserPermission,
        pushToast,
        dismissToast,
        markAllNotificationsRead,
        clearNotifications,
        addDeadlineNotification,
        requestBrowserPermission,
        sendBrowserNotification,
      }}
    >
      {children}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
