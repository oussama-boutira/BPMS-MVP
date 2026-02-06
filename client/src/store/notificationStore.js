import { create } from "zustand";
import { notificationsAPI } from "../services/api";

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  // Fetch notifications
  fetchNotifications: async (organizationId) => {
    set({ isLoading: true });
    try {
      const { data } = await notificationsAPI.list(organizationId, {
        limit: 50,
      });
      set({ notifications: data.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
    }
  },

  // Fetch unread count
  fetchUnreadCount: async (organizationId) => {
    try {
      const { data } = await notificationsAPI.getCount(organizationId);
      set({ unreadCount: data.data.count });
    } catch (error) {
      // Ignore
    }
  },

  // Mark as read
  markAsRead: async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      set({
        notifications: get().notifications.map((n) =>
          n.id === id ? { ...n, is_read: true } : n,
        ),
        unreadCount: Math.max(0, get().unreadCount - 1),
      });
    } catch (error) {
      // Ignore
    }
  },

  // Mark all as read
  markAllAsRead: async (organizationId) => {
    try {
      await notificationsAPI.markAllAsRead(organizationId);
      set({
        notifications: get().notifications.map((n) => ({
          ...n,
          is_read: true,
        })),
        unreadCount: 0,
      });
    } catch (error) {
      // Ignore
    }
  },

  // Delete notification
  deleteNotification: async (id) => {
    try {
      await notificationsAPI.delete(id);
      const notification = get().notifications.find((n) => n.id === id);
      set({
        notifications: get().notifications.filter((n) => n.id !== id),
        unreadCount:
          notification && !notification.is_read
            ? Math.max(0, get().unreadCount - 1)
            : get().unreadCount,
      });
    } catch (error) {
      // Ignore
    }
  },
}));

export default useNotificationStore;
