import { Router } from 'express';
import {
  getDepartments,
  getPrograms,
  getSemesters,
  getStudentMe,
  patchDepartment,
  patchProgram,
  patchSemester,
  postDepartment,
  postProgram,
  postSemester,
  updateStudentMe,
} from '../controllers/academicController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { ROLES } from '../constants/roles.js';
import {
  createDepartmentSchema,
  createProgramSchema,
  createSemesterSchema,
  updateDepartmentSchema,
  updateMyStudentProfileSchema,
  updateProgramSchema,
  updateSemesterSchema,
} from '../validators/academicValidator.js';

const router = Router();

router.use(protect);

// Departments
router.get('/departments', getDepartments);
router.post(
  '/departments',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createDepartmentSchema),
  postDepartment
);
router.patch(
  '/departments/:id',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(updateDepartmentSchema),
  patchDepartment
);

// Programs
router.get('/programs', getPrograms);
router.post(
  '/programs',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createProgramSchema),
  postProgram
);
router.patch(
  '/programs/:id',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(updateProgramSchema),
  patchProgram
);

// Semesters
router.get('/semesters', getSemesters);
router.post(
  '/semesters',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(createSemesterSchema),
  postSemester
);
router.patch(
  '/semesters/:id',
  authorize(ROLES.ACADEMIC_ADMIN),
  validateBody(updateSemesterSchema),
  patchSemester
);

// Authenticated student self-profile (strictly scoped to req.user.studentId)
router.get('/students/me', authorize(ROLES.STUDENT), getStudentMe);
router.patch(
  '/students/me',
  authorize(ROLES.STUDENT),
  validateBody(updateMyStudentProfileSchema),
  updateStudentMe
);

export default router;