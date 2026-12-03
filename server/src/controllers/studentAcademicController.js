import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  listStudentsAdmin,
  registerStudentAtomic,
  updateStudentByAdmin,
} from '../services/studentRecordService.js';
import {
  createCourse,
  createCourseSection,
  listAllEnrollments,
  listCourseSections,
  listCourses,
  listMyEnrollments,
  reviewEnrollmentTransactional,
  submitEnrollmentRequest,
  updateCourse,
} from '../services/courseEnrollmentService.js';
import {
  createExam,
  listExams,
  listMyPublishedResults,
  listResultsAdmin,
  recordStudentResult,
  updateResultByAdmin,
} from '../services/examResultService.js';
import {
  createFeeVoucher,
  listFeesAdmin,
  listMyFees,
  listMyPayments,
  listPaymentsAdmin,
  submitPaymentRecord,
  verifyPaymentTransactional,
} from '../services/feePaymentService.js';
import {
  getAcademicDashboardData,
  getAcademicReportsData,
  getStudentDashboardOverview,
} from '../services/academicDashboardService.js';

export const getStudents = asyncHandler(async (req, res) => {
  const students = await listStudentsAdmin(req.query);
  res.status(200).json(new ApiResponse('Students fetched.', { students }));
});

export const postStudent = asyncHandler(async (req, res) => {
  const student = await registerStudentAtomic(req.body);
  res.status(201).json(new ApiResponse('Student account and profile registered.', { student }));
});

export const patchStudent = asyncHandler(async (req, res) => {
  const student = await updateStudentByAdmin(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Student record updated.', { student }));
});

export const getCourses = asyncHandler(async (req, res) => {
  const courses = await listCourses(req.query);
  res.status(200).json(new ApiResponse('Courses fetched.', { courses }));
});

export const postCourse = asyncHandler(async (req, res) => {
  const course = await createCourse(req.body);
  res.status(201).json(new ApiResponse('Course created.', { course }));
});

export const patchCourse = asyncHandler(async (req, res) => {
  const course = await updateCourse(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Course updated.', { course }));
});

export const getSections = asyncHandler(async (req, res) => {
  const sections = await listCourseSections(req.query);
  res.status(200).json(new ApiResponse('Course sections fetched.', { sections }));
});

export const postSection = asyncHandler(async (req, res) => {
  const section = await createCourseSection(req.body);
  res.status(201).json(new ApiResponse('Course section created.', { section }));
});

export const postEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await submitEnrollmentRequest(req.user.studentId, req.body);
  res.status(201).json(new ApiResponse('Enrollment request submitted.', { enrollment }));
});

export const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await listMyEnrollments(req.user.studentId);
  res.status(200).json(new ApiResponse('My enrollments fetched.', { enrollments }));
});

export const getAllEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await listAllEnrollments(req.query);
  res.status(200).json(new ApiResponse('Enrollments fetched.', { enrollments }));
});

export const patchEnrollmentDecision = asyncHandler(async (req, res) => {
  const enrollment = await reviewEnrollmentTransactional(req.params.id, req.user._id, req.body);
  res.status(200).json(new ApiResponse('Enrollment decision processed.', { enrollment }));
});

export const getExams = asyncHandler(async (req, res) => {
  const exams = await listExams();
  res.status(200).json(new ApiResponse('Examinations fetched.', { exams }));
});

export const postExam = asyncHandler(async (req, res) => {
  const exam = await createExam(req.user._id, req.body);
  res.status(201).json(new ApiResponse('Examination created.', { exam }));
});

export const getAdminResults = asyncHandler(async (req, res) => {
  const results = await listResultsAdmin();
  res.status(200).json(new ApiResponse('Results fetched.', { results }));
});

export const getStudentResults = asyncHandler(async (req, res) => {
  const results = await listMyPublishedResults(req.user.studentId);
  res.status(200).json(new ApiResponse('Published results fetched.', { results }));
});

export const postResult = asyncHandler(async (req, res) => {
  const result = await recordStudentResult(req.user._id, req.body);
  res.status(201).json(new ApiResponse('Result recorded.', { result }));
});

export const patchResult = asyncHandler(async (req, res) => {
  const result = await updateResultByAdmin(req.params.id, req.user._id, req.body);
  res.status(200).json(new ApiResponse('Result updated.', { result }));
});

export const getAdminFees = asyncHandler(async (req, res) => {
  const fees = await listFeesAdmin();
  res.status(200).json(new ApiResponse('Fee vouchers fetched.', { fees }));
});

export const getStudentFees = asyncHandler(async (req, res) => {
  const fees = await listMyFees(req.user.studentId);
  res.status(200).json(new ApiResponse('My fee vouchers fetched.', { fees }));
});

export const postFeeVoucher = asyncHandler(async (req, res) => {
  const fee = await createFeeVoucher(req.user._id, req.body);
  res.status(201).json(new ApiResponse('Fee voucher created.', { fee }));
});

export const postPayment = asyncHandler(async (req, res) => {
  const payment = await submitPaymentRecord(req.user.studentId, req.body);
  res.status(201).json(
    new ApiResponse('Payment record submitted for administrative verification.', { payment })
  );
});

export const getStudentPayments = asyncHandler(async (req, res) => {
  const payments = await listMyPayments(req.user.studentId);
  res.status(200).json(new ApiResponse('My payment history fetched.', { payments }));
});

export const getAdminPayments = asyncHandler(async (req, res) => {
  const payments = await listPaymentsAdmin();
  res.status(200).json(new ApiResponse('Payment records fetched.', { payments }));
});

export const patchVerifyPayment = asyncHandler(async (req, res) => {
  const payment = await verifyPaymentTransactional(req.params.id, req.user._id, req.body);
  res.status(200).json(new ApiResponse('Payment verification processed.', { payment }));
});

export const getAcademicDashboard = asyncHandler(async (req, res) => {
  const data = await getAcademicDashboardData();
  res.status(200).json(new ApiResponse('Academic dashboard metrics fetched.', data));
});

export const getAcademicReports = asyncHandler(async (req, res) => {
  const data = await getAcademicReportsData();
  res.status(200).json(new ApiResponse('Academic reports generated.', data));
});

export const getStudentOverview = asyncHandler(async (req, res) => {
  const data = await getStudentDashboardOverview(req.user.studentId, req.user._id);
  res.status(200).json(new ApiResponse('Student overview fetched.', data));
});