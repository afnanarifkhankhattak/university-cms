import { apiClient } from './apiClient';

export const hostelService = {
  async getDashboard() {
    const res = await apiClient.get('/dashboard/hostel');
    return res.data?.data;
  },

  async getReports() {
    const res = await apiClient.get('/reports/hostel');
    return res.data?.data;
  },

  async getHostels(params = {}) {
    const res = await apiClient.get('/hostels', { params });
    return res.data?.data?.hostels || [];
  },

  async createHostel(payload) {
    const res = await apiClient.post('/hostels', payload);
    return res.data?.data?.hostel;
  },

  async updateHostel(id, payload) {
    const res = await apiClient.patch(`/hostels/${id}`, payload);
    return res.data?.data?.hostel;
  },

  async getRooms(params = {}) {
    const res = await apiClient.get('/rooms', { params });
    return res.data?.data?.rooms || [];
  },

  async createRoom(payload) {
    const res = await apiClient.post('/rooms', payload);
    return res.data?.data?.room;
  },

  async updateRoom(id, payload) {
    const res = await apiClient.patch(`/rooms/${id}`, payload);
    return res.data?.data?.room;
  },

  async submitApplication(payload) {
    const res = await apiClient.post('/hostel-applications', payload);
    return res.data?.data?.application;
  },

  async getMyApplications() {
    const res = await apiClient.get('/hostel-applications/my');
    return res.data?.data?.applications || [];
  },

  async getAllApplications(params = {}) {
    const res = await apiClient.get('/hostel-applications', { params });
    return res.data?.data?.applications || [];
  },

  async decideApplication(id, payload) {
    const res = await apiClient.patch(`/hostel-applications/${id}/decision`, payload);
    return res.data?.data?.application;
  },

  async allocateRoom(payload) {
    const res = await apiClient.post('/room-allocations', payload);
    return res.data?.data?.allocation;
  },

  async getAllocations(params = {}) {
    const res = await apiClient.get('/room-allocations', { params });
    return res.data?.data?.allocations || [];
  },

  async getMyAllocations() {
    const res = await apiClient.get('/room-allocations/my');
    return res.data?.data || { active: null, history: [] };
  },

  async cancelAllocation(id, payload) {
    const res = await apiClient.patch(`/room-allocations/${id}/cancel`, payload);
    return res.data?.data?.allocation;
  },

  async submitTransferRequest(payload) {
    const res = await apiClient.post('/room-transfers', payload);
    return res.data?.data?.transfer;
  },

  async getMyTransferRequests() {
    const res = await apiClient.get('/room-transfers/my');
    return res.data?.data?.transfers || [];
  },

  async getAllTransferRequests() {
    const res = await apiClient.get('/room-transfers');
    return res.data?.data?.transfers || [];
  },

  async decideTransferRequest(id, payload) {
    const res = await apiClient.patch(`/room-transfers/${id}/decision`, payload);
    return res.data?.data?.transfer;
  },

  async submitComplaint(payload) {
    const res = await apiClient.post('/complaints', payload);
    return res.data?.data?.complaint;
  },

  async getMyComplaints() {
    const res = await apiClient.get('/complaints/my');
    return res.data?.data?.complaints || [];
  },

  async getAllComplaints(params = {}) {
    const res = await apiClient.get('/complaints', { params });
    return res.data?.data?.complaints || [];
  },

  async updateComplaintStatus(id, payload) {
    const res = await apiClient.patch(`/complaints/${id}/status`, payload);
    return res.data?.data;
  },

  async getMaintenance() {
    const res = await apiClient.get('/maintenance');
    return res.data?.data?.requests || [];
  },

  async createMaintenance(payload) {
    const res = await apiClient.post('/maintenance', payload);
    return res.data?.data?.request;
  },

  async updateMaintenance(id, payload) {
    const res = await apiClient.patch(`/maintenance/${id}`, payload);
    return res.data?.data?.request;
  },

  async getRoommatePreferences(semesterId) {
    const res = await apiClient.get('/roommates/preferences', {
      params: semesterId ? { semesterId } : undefined,
    });
    return res.data?.data;
  },

  async saveRoommatePreferences(payload) {
    const res = await apiClient.put('/roommates/preferences', payload);
    return res.data?.data?.preference;
  },

  async getRoommateRecommendations(semesterId) {
    const res = await apiClient.get('/roommates/recommendations', {
      params: semesterId ? { semesterId } : undefined,
    });
    return res.data?.data;
  },

  async voteRoommate(payload) {
    const res = await apiClient.post('/roommates/votes', payload);
    return res.data?.data?.vote;
  },
};