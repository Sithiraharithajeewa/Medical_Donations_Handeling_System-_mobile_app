import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { ROLE_KEYS } from '../constants/roles';
import { notificationService } from '../services/notificationService';
import { useAppSession } from './AppSessionContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { session } = useAppSession();
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!session.isAuthenticated || session.role !== ROLE_KEYS.DONOR) {
      setItems([]);
      setError('');
      return [];
    }

    setBusy(true);
    setError('');

    try {
      const nextItems = await notificationService.getDonorNotifications();
      setItems(Array.isArray(nextItems) ? nextItems : []);
      return nextItems;
    } catch (refreshError) {
      setError(refreshError.message || 'Unable to load notifications.');
      return [];
    } finally {
      setBusy(false);
    }
  }, [session.isAuthenticated, session.role]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      items,
      busy,
      error,
      unreadCount: items.filter((item) => !item.isRead).length,
      refresh,
      async markAsRead(notificationId) {
        if (session.role !== ROLE_KEYS.DONOR) {
          return;
        }

        await notificationService.markDonorNotificationRead(notificationId);
        setItems((current) =>
          current.map((item) =>
            item.id === notificationId ? { ...item, isRead: true } : item,
          ),
        );
      },
    }),
    [busy, error, items, refresh, session.role],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }

  return context;
}
