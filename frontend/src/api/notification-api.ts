import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'

function requireToken(): string {
  const token = getAccessToken()
  if (!token) {
    throw new Error('Authentication required')
  }
  return token
}

// Notification API exports
export const notificationAPI = {
  getNotifications: async () => {
    return fetchApi('/notifications', {
      method: 'GET',
      token: requireToken(),
    })
  },

  markAsRead: async (notificationId: string) => {
    return fetchApi(`/notifications/${notificationId}/read`, {
      method: 'POST',
      token: requireToken(),
    })
  },

  deleteNotification: async (notificationId: string) => {
    return fetchApi(`/notifications/${notificationId}`, {
      method: 'DELETE',
      token: requireToken(),
    })
  },

  sendNotification: async (userId: string, message: string, type: string) => {
    return fetchApi('/notifications', {
      method: 'POST',
      token: requireToken(),
      body: { user_id: userId, message, type },
    })
  },
}
