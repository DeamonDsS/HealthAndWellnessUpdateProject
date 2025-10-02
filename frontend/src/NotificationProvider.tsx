// file: src/contexts/NotificationProvider.tsx

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { AppNotification } from './interface/notification';
import { GetNotifications } from './services/notification';
import { translateNotificationContent } from './hooks/notificationUtils';

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  setNotifications: React.Dispatch<React.SetStateAction<AppNotification[]>>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation(['sys_noti']);
  const apiUrl = import.meta.env.VITE_WS_URL;


  useEffect(() => {
    const token = localStorage.getItem('token');

    
    async function fetchInitialNotifications() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await GetNotifications();
        setNotifications(data);
      } catch (err) {
        console.error('Failed to fetch initial notifications:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchInitialNotifications();

    // --- WebSocket Connection 
    if (!token) return;

    const ws = new WebSocket(`${apiUrl}/ws?token=${token}`);
    ws.onopen = () => console.log('Global WebSocket Connected.');

    ws.onmessage = (event) => {
      try {
        const newNotification: AppNotification = JSON.parse(event.data);

        setNotifications((prev) => [newNotification, ...prev]);

        const message = translateNotificationContent(newNotification.content, t);
        toast(message, {
          description: "คลิกเพื่อดูการแจ้งเตือนทั้งหมด",
          action: {
            label: 'ดูเลย',
            onClick: () => {
              if (window.location.pathname !== '/notifications') {
                window.location.href = '/notifications';
              }
            },
          },
        });
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    };

    ws.onerror = (error) => console.error('Global WebSocket Error:', error);
    ws.onclose = () => console.log('Global WebSocket Disconnected.');

    return () => {
      console.log("Closing global WebSocket connection.");
      ws.close();
    };
  }, [apiUrl, t]);


  useEffect(() => {
    const count = notifications.filter((n) => !n.is_read).length;
    setUnreadCount(count);
  }, [notifications]);

  // ค่าที่จะส่งให้คอมโพเนนต์ลูก
  const value = { notifications, unreadCount, loading, setNotifications };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
