import { apiClient } from './apiClient';

export const notificationService = {
  async getMine() {
    const res = await apiClient.get('/notifications');
    return res.data?.data || { items: [], unreadCount: 0 };
  },
  async markRead(id) {
    const res = await apiClient.patch(`/notifications/${id}/read`);
    return res.data?.data?.notification;
  },
  async send(payload) {
    const res = await apiClient.post('/notifications', payload);
    return res.data?.data;
  },
};