import { z } from 'zod';
import { DEGREE_LEVELS } from '../constants/enums.js';

export const createDepartmentSchema = z.object({
  code: z.string().trim().min(2, 'Code is required').max(15),
  name: z.string().trim().min(2, 'Department name is required').max(120),
  description: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const createProgramSchema = z.object({
  departmentId: z.string().trim().min(1, 'Department is required'),
  code: z.string().trim().min(2, 'Program code is required').max(20),
  name: z.string().trim().min(2, 'Program name is required').max(140),
  degreeLevel: z.enum(DEGREE_LEVELS).optional().default('BS'),
  totalSemesters: z.coerce.number().int().min(1).max(16).optional().default(8),
  totalCreditHours: z.coerce.number().int().min(1).max(300).optional().default(132),
  isActive: z.boolean().optional().default(true),
});

export const updateProgramSchema = createProgramSchema.partial();

export const createSemesterSchema = z
  .object({
    name: z.string().trim().min(2, 'Semester name is required').max(80),
    code: z.string().trim().min(2, 'Semester code is required').max(20),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    enrollmentOpen: z.boolean().optional().default(false),
    isCurrent: z.boolean().optional().default(false),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export const updateSemesterSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  code: z.string().trim().min(2).max(20).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  enrollmentOpen: z.boolean().optional(),
  isCurrent: z.boolean().optional(),
});

export const updateMyStudentProfileSchema = z.object({
  phone: z.string().trim().max(25).optional(),
  address: z.string().trim().max(300).optional(),
  emergencyContact: z
    .object({
      name: z.string().trim().max(100).optional().default(''),
      relation: z.string().trim().max(50).optional().default(''),
      phone: z.string().trim().max(25).optional().default(''),
    })
    .optional(),
});