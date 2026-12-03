import { Router } from 'express';
import {
  getAcademicDashboard,
  getAcademicReports,
  getAdminFees,
  getAdminPayments,
  getAdminResults,
  getAllEnrollments,
  getCourses,
  getExams,
  getMyEnrollments,
  getSections,
  getStudentFees,
  getStudentOverview,
  getStudentPayments,
  getStudentResults,
  getStudents,
  patchCourse,
  patchEnrollmentDecision,
  patchResult,
  patchStudent,
  patchVerifyPayment,
  postCourse,
  postEnrollment,
  postExam,
  postFeeVoucher,
  postPayment,
  postResult,
  postSection,
  postStudent,
} from '../controllers/studentAcademicController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { ROLES } from '../constants/roles.js';
import {
  createCourseSchema,
  createCourseSectionSchema,
  createEnrollmentRequestSchema,
  createExamSchema,
  createFeeVoucherSchema,
  recordResultSchema,
  registerStudentSchema,
  reviewEnrollmentSchema,
  submitPaymentSchema,
  updateCourseSchema,
  updateResultSchema,
  updateStudentAdminSchema,
  verifyPaymentSchema,
} from '../validators/studentAcademicValidator.js';

const router = Router();

router.use(protect);

// Student Records (Academic Admin full management; Hostel Admin read-only list)
router.get(
  '/students',
  authorize(ROLES.ACADEMIC_ADMIN, ROLES.HOSTEL_ADMIN),
  getStudents
);
router.post(
  '/students',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(registerStudentSchema),
  postStudent
);
router.patch(
  '/students/:id',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(updateStudentAdminSchema),
  patchStudent
);

// Courses & Sections
router.get('/courses', getCourses);
router.post(
  '/courses',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createCourseSchema),
  postCourse
);
router.patch(
  '/courses/:id',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(updateCourseSchema),
  patchCourse
);

router.get('/course-sections', getSections);
router.post(
  '/course-sections',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createCourseSectionSchema),
  postSection
);

// Enrollments
router.post(
  '/enrollments',
  authorize(ROLES.STUDENT),
  validateBody(createEnrollmentRequestSchema),
  postEnrollment
);
router.get('/enrollments/my', authorize(ROLES.STUDENT), getMyEnrollments);
router.get('/enrollments', authorize(ROLES.ACADEMIC_ADMIN), getAllEnrollments);
router.patch(
  '/enrollments/:id/decision',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(reviewEnrollmentSchema),
  patchEnrollmentDecision
);

// Exams & Results
router.get('/exams', getExams);
router.post(
  '/exams',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createExamSchema),
  postExam
);

router.get('/results/my', authorize(ROLES.STUDENT), getStudentResults);
router.get('/results', authorize(ROLES.ACADEMIC_ADMIN), getAdminResults);
router.post(
  '/results',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(recordResultSchema),
  postResult
);
router.patch(
  '/results/:id',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(updateResultSchema),
  patchResult
);

// PKR Fees & Payments
router.get('/fees/my', authorize(ROLES.STUDENT), getStudentFees);
router.get('/fees', authorize(ROLES.ACADEMIC_ADMIN), getAdminFees);
router.post(
  '/fees',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createFeeVoucherSchema),
  postFeeVoucher
);

router.post(
  '/payments',
  authorize(ROLES.STUDENT),
  validateBody(submitPaymentSchema),
  postPayment
);
router.get('/payments/my', authorize(ROLES.STUDENT), getStudentPayments);
router.get('/payments', authorize(ROLES.ACADEMIC_ADMIN), getAdminPayments);
router.patch(
  '/payments/:id/verify',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(verifyPaymentSchema),
  patchVerifyPayment
);

// Academic & Student Dashboards + Reports
router.get('/dashboard/academic', authorize(ROLES.ACADEMIC_ADMIN), getAcademicDashboard);
router.get('/reports/academic', authorize(ROLES.ACADEMIC_ADMIN), getAcademicReports);
router.get('/dashboard/student', authorize(ROLES.STUDENT), getStudentOverview);

export default router;