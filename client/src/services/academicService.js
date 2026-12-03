import { apiClient } from './apiClient';

export const academicService = {
  async getDepartments() {
    const res = await apiClient.get('/departments');
    return res.data?.data?.departments || [];
  },
  async createDepartment(payload) {
    const res = await apiClient.post('/departments', payload);
    return res.data?.data?.department;
  },
  async getPrograms() {
    const res = await apiClient.get('/programs');
    return res.data?.data?.programs || [];
  },
  async createProgram(payload) {
    const res = await apiClient.post('/programs', payload);
    return res.data?.data?.program;
  },
  async getSemesters() {
    const res = await apiClient.get('/semesters');
    return res.data?.data?.semesters || [];
  },
  async createSemester(payload) {
    const res = await apiClient.post('/semesters', payload);
    return res.data?.data?.semester;
  },
  async getMyProfile() {
    const res = await apiClient.get('/students/me');
    return res.data?.data?.student;
  },
  async updateMyProfile(payload) {
    const res = await apiClient.patch('/students/me', payload);
    return res.data?.data?.student;
  },
};