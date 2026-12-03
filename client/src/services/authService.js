import { apiClient } from './apiClient';

export const authService = {
  async login(credentials) {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data?.data?.user;
  },

  async logout() {
    await apiClient.post('/auth/logout');
  },

  async getCurrentUser() {
    const response = await apiClient.get('/auth/me');
    return response.data?.data?.user;
  },

  async changePassword(payload) {
    const response = await apiClient.patch('/auth/change-password', payload);
    return response.data;
  },
};