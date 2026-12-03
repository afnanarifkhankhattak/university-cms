import { z } from 'zod';
import {
  ACADEMIC_STATUS,
  EXAM_TYPES,
  FEE_CATEGORIES,
  GENDER_TYPES,
  PAYMENT_METHODS,
} from '../constants/enums.js';

export const registerStudentSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  registrationNumber: z.string().trim().min(2, 'Registration number is required').max(40),
  departmentId: z.string().trim().min(1, 'Department is required'),
  programId: z.string().trim().min(1, 'Program is required'),
  currentSemesterId: z.string().trim().optional().nullable(),
  gender: z.enum(GENDER_TYPES),
  phone: z.string().trim().max(25).optional().default(''),
  address: z.string().trim().max(300).optional().default(''),
  academicStatus: z.enum(ACADEMIC_STATUS).optional().default('ACTIVE'),
});

export const updateStudentAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  departmentId: z.string().trim().optional(),
  programId: z.string().trim().optional(),
  currentSemesterId: z.string().trim().nullable().optional(),
  phone: z.string().trim().max(25).optional(),
  address: z.string().trim().max(300).optional(),
  academicStatus: z.enum(ACADEMIC_STATUS).optional(),
  isActive: z.boolean().optional(),
});

export const createCourseSchema = z.object({
  courseCode: z.string().trim().min(2, 'Course code is required').max(25),
  title: z.string().trim().min(2, 'Course title is required').max(150),
  creditHours: z.coerce.number().int().min(1).max(6),
  departmentId: z.string().trim().min(1, 'Department is required'),
  programIds: z.array(z.string().trim()).optional().default([]),
  prerequisiteCourseIds: z.array(z.string().trim()).optional().default([]),
  description: z.string().trim().max(600).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const updateCourseSchema = createCourseSchema.partial();

export const createCourseSectionSchema = z.object({
  courseId: z.string().trim().min(1, 'Course is required'),
  semesterId: z.string().trim().optional(),
  sectionCode: z.string().trim().min(1, 'Section code is required').max(15),
  instructorName: z.string().trim().min(2, 'Instructor name is required').max(120),
  schedule: z.string().trim().max(120).optional().default('TBD'),
  roomLocation: z.string().trim().max(80).optional().default('TBD'),
  maxCapacity: z.coerce.number().int().min(1).max(500).optional().default(40),
  isOpen: z.boolean().optional().default(true),
});

export const createEnrollmentRequestSchema = z.object({
  courseSectionId: z.string().trim().min(1, 'Course section is required'),
});

export const reviewEnrollmentSchema = z.object({
  decision: z.enum(['ENROLLED', 'REJECTED']),
  remarks: z.string().trim().max(300).optional().default(''),
});

export const createExamSchema = z.object({
  courseSectionId: z.string().trim().min(1, 'Course section is required'),
  semesterId: z.string().trim().optional(),
  examType: z.enum(EXAM_TYPES),
  title: z.string().trim().min(2, 'Exam title is required').max(140),
  examDate: z.coerce.date(),
  venue: z.string().trim().max(100).optional().default('Main Examination Hall'),
  totalMarks: z.coerce.number().min(1).max(500),
  weightagePercent: z.coerce.number().min(0).max(100),
});

export const recordResultSchema = z.object({
  examId: z.string().trim().min(1, 'Exam is required'),
  studentId: z.string().trim().min(1, 'Student is required'),
  obtainedMarks: z.coerce.number().min(0),
  remarks: z.string().trim().max(300).optional().default(''),
  isPublished: z.boolean().optional().default(false),
});

export const updateResultSchema = z.object({
  obtainedMarks: z.coerce.number().min(0).optional(),
  remarks: z.string().trim().max(300).optional(),
  isPublished: z.boolean().optional(),
});

export const createFeeVoucherSchema = z.object({
  studentId: z.string().trim().min(1, 'Student is required'),
  semesterId: z.string().trim().optional(),
  voucherNumber: z.string().trim().min(3, 'Voucher number is required').max(50),
  category: z.enum(FEE_CATEGORIES),
  totalAmount: z.coerce.number().min(1, 'Amount must be greater than 0'),
  dueDate: z.coerce.date(),
  lineItems: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        amount: z.coerce.number().min(0),
      })
    )
    .optional()
    .default([]),
});

export const submitPaymentSchema = z.object({
  feeId: z.string().trim().min(1, 'Fee voucher is required'),
  amount: z.coerce.number().min(1, 'Payment amount must be greater than 0'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  referenceNumber: z.string().trim().min(2, 'Challan or reference number is required').max(80),
  notes: z.string().trim().max(400).optional().default(''),
});

export const verifyPaymentSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().trim().max(400).optional().default(''),
});