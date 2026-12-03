import { z } from 'zod';
import {
  CLEANLINESS_LEVELS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITY,
  COMPLAINT_STATUS,
  GUEST_PREFERENCES,
  HOSTEL_GENDER_TYPES,
  HOSTEL_STATUS,
  MAINTENANCE_STATUS,
  NOISE_TOLERANCES,
  ROOM_STATUS,
  ROOM_TYPES,
  SLEEP_SCHEDULES,
  SMOKING_STATUSES,
  STUDY_HABITS,
} from '../constants/enums.js';

export const createHostelSchema = z.object({
  code: z.string().trim().min(2, 'Hostel code is required').max(20),
  name: z.string().trim().min(2, 'Hostel name is required').max(120),
  genderType: z.enum(HOSTEL_GENDER_TYPES),
  location: z.string().trim().min(2, 'Location is required').max(200),
  wardenName: z.string().trim().max(120).optional().default(''),
  contactNumber: z.string().trim().max(30).optional().default(''),
  status: z.enum(HOSTEL_STATUS).optional().default('ACTIVE'),
  description: z.string().trim().max(500).optional().default(''),
});

export const updateHostelSchema = createHostelSchema.partial();

export const createRoomSchema = z.object({
  hostelId: z.string().trim().min(1, 'Hostel is required'),
  roomNumber: z.string().trim().min(1, 'Room number is required').max(25),
  floor: z.coerce.number().int().min(0).max(50).optional().default(1),
  roomType: z.enum(ROOM_TYPES),
  capacity: z.coerce.number().int().min(1).max(12),
  status: z.enum(ROOM_STATUS).optional().default('AVAILABLE'),
  amenities: z.array(z.string().trim().max(50)).optional().default([]),
});

export const updateRoomSchema = z.object({
  roomNumber: z.string().trim().min(1).max(25).optional(),
  floor: z.coerce.number().int().min(0).max(50).optional(),
  roomType: z.enum(ROOM_TYPES).optional(),
  capacity: z.coerce.number().int().min(1).max(12).optional(),
  status: z.enum(ROOM_STATUS).optional(),
  amenities: z.array(z.string().trim().max(50)).optional(),
});

export const createHostelApplicationSchema = z.object({
  semesterId: z.string().trim().optional(),
  preferredHostelId: z.string().trim().optional().nullable(),
  preferredRoomType: z.enum(ROOM_TYPES).optional().default('DOUBLE'),
  reason: z.string().trim().min(5, 'Please explain why you need hostel accommodation').max(600),
});

export const reviewHostelApplicationSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  decisionRemarks: z.string().trim().max(400).optional().default(''),
});

export const allocateRoomSchema = z.object({
  studentId: z.string().trim().min(1, 'Student is required'),
  roomId: z.string().trim().min(1, 'Room is required'),
  bedNumber: z.coerce.number().int().min(1).max(12),
  applicationId: z.string().trim().optional().nullable(),
  semesterId: z.string().trim().optional(),
});

export const cancelAllocationSchema = z.object({
  endReason: z.string().trim().max(300).optional().default('Allocation cancelled by hostel admin'),
});

export const createTransferRequestSchema = z.object({
  requestedHostelId: z.string().trim().optional().nullable(),
  requestedRoomId: z.string().trim().optional().nullable(),
  reason: z.string().trim().min(5, 'Please provide a transfer reason').max(600),
});

export const reviewTransferRequestSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  targetRoomId: z.string().trim().optional(),
  targetBedNumber: z.coerce.number().int().min(1).max(12).optional(),
  decisionRemarks: z.string().trim().max(400).optional().default(''),
});

export const createComplaintSchema = z.object({
  hostelId: z.string().trim().optional(),
  roomId: z.string().trim().optional().nullable(),
  subject: z.string().trim().min(3, 'Subject is required').max(140),
  description: z.string().trim().min(5, 'Description is required').max(1000),
  category: z.enum(COMPLAINT_CATEGORIES),
  priority: z.enum(COMPLAINT_PRIORITY).optional().default('MEDIUM'),
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUS),
  resolutionNotes: z.string().trim().max(600).optional().default(''),
  createMaintenanceOrder: z.boolean().optional().default(false),
  assignedToName: z.string().trim().max(120).optional().default(''),
});

export const createMaintenanceSchema = z.object({
  complaintId: z.string().trim().optional().nullable(),
  hostelId: z.string().trim().min(1, 'Hostel is required'),
  roomId: z.string().trim().optional().nullable(),
  title: z.string().trim().min(3, 'Title is required').max(150),
  description: z.string().trim().max(1000).optional().default(''),
  assignedToName: z.string().trim().max(120).optional().default(''),
  priority: z.enum(COMPLAINT_PRIORITY).optional().default('MEDIUM'),
  scheduledDate: z.coerce.date().optional().nullable(),
});

export const updateMaintenanceSchema = z.object({
  assignedToName: z.string().trim().max(120).optional(),
  status: z.enum(MAINTENANCE_STATUS).optional(),
  workNotes: z.string().trim().max(600).optional(),
});

export const upsertRoommatePreferenceSchema = z.object({
  semesterId: z.string().trim().optional(),
  sleepSchedule: z.enum(SLEEP_SCHEDULES),
  studyHabit: z.enum(STUDY_HABITS),
  cleanlinessLevel: z.enum(CLEANLINESS_LEVELS),
  noiseTolerance: z.enum(NOISE_TOLERANCES),
  guestPreference: z.enum(GUEST_PREFERENCES),
  smokingStatus: z.enum(SMOKING_STATUSES),
  isSeekingRoommate: z.boolean().optional().default(true),
});

export const castRoommateVoteSchema = z.object({
  candidateStudentId: z.string().trim().min(1, 'Candidate student is required'),
  semesterId: z.string().trim().optional(),
});