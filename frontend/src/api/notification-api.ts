// Notification API exports
export const notificationAPI = {
  getNotifications: async () => {
    const response = await fetch(`/api/v1/notifications`);
    return response.json();
  },

  markAsRead: async (notificationId: string) => {
    const response = await fetch(`/api/v1/notifications/${notificationId}/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  deleteNotification: async (notificationId: string) => {
    const response = await fetch(`/api/v1/notifications/${notificationId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  sendNotification: async (userId: string, message: string, type: string) => {
    const response = await fetch(`/api/v1/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, message, type }),
    });
    return response.json();
  },
};
