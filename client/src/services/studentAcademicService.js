import { apiClient } from './apiClient';

export const studentAcademicService = {
  async getStudentDashboard() {
    const res = await apiClient.get('/dashboard/student');
    return res.data?.data;
  },

  async getAcademicDashboard() {
    const res = await apiClient.get('/dashboard/academic');
    return res.data?.data;
  },

  async getAcademicReports() {
    const res = await apiClient.get('/reports/academic');
    return res.data?.data;
  },

  async getStudents(params = {}) {
    const res = await apiClient.get('/students', { params });
    return res.data?.data?.students || [];
  },

  async registerStudent(payload) {
    const res = await apiClient.post('/students', payload);
    return res.data?.data?.student;
  },

  async updateStudent(id, payload) {
    const res = await apiClient.patch(`/students/${id}`, payload);
    return res.data?.data?.student;
  },

  async getCourses(params = {}) {
    const res = await apiClient.get('/courses', { params });
    return res.data?.data?.courses || [];
  },

  async createCourse(payload) {
    const res = await apiClient.post('/courses', payload);
    return res.data?.data?.course;
  },

  async getCourseSections(params = {}) {
    const res = await apiClient.get('/course-sections', { params });
    return res.data?.data?.sections || [];
  },

  async createCourseSection(payload) {
    const res = await apiClient.post('/course-sections', payload);
    return res.data?.data?.section;
  },

  async submitEnrollment(payload) {
    const res = await apiClient.post('/enrollments', payload);
    return res.data?.data?.enrollment;
  },

  async getMyEnrollments() {
    const res = await apiClient.get('/enrollments/my');
    return res.data?.data?.enrollments || [];
  },

  async getAllEnrollments(params = {}) {
    const res = await apiClient.get('/enrollments', { params });
    return res.data?.data?.enrollments || [];
  },

  async decideEnrollment(id, payload) {
    const res = await apiClient.patch(`/enrollments/${id}/decision`, payload);
    return res.data?.data?.enrollment;
  },

  async getExams() {
    const res = await apiClient.get('/exams');
    return res.data?.data?.exams || [];
  },

  async createExam(payload) {
    const res = await apiClient.post('/exams', payload);
    return res.data?.data?.exam;
  },

  async getMyResults() {
    const res = await apiClient.get('/results/my');
    return res.data?.data?.results || [];
  },

  async getAdminResults() {
    const res = await apiClient.get('/results');
    return res.data?.data?.results || [];
  },

  async recordResult(payload) {
    const res = await apiClient.post('/results', payload);
    return res.data?.data?.result;
  },

  async updateResult(id, payload) {
    const res = await apiClient.patch(`/results/${id}`, payload);
    return res.data?.data?.result;
  },

  async getMyFees() {
    const res = await apiClient.get('/fees/my');
    return res.data?.data?.fees || [];
  },

  async getAdminFees() {
    const res = await apiClient.get('/fees');
    return res.data?.data?.fees || [];
  },

  async createFeeVoucher(payload) {
    const res = await apiClient.post('/fees', payload);
    return res.data?.data?.fee;
  },

  async submitPayment(payload) {
    const res = await apiClient.post('/payments', payload);
    return res.data?.data?.payment;
  },

  async getMyPayments() {
    const res = await apiClient.get('/payments/my');
    return res.data?.data?.payments || [];
  },

  async getAdminPayments() {
    const res = await apiClient.get('/payments');
    return res.data?.data?.payments || [];
  },

  async verifyPayment(id, payload) {
    const res = await apiClient.patch(`/payments/${id}/verify`, payload);
    return res.data?.data?.payment;
  },
};