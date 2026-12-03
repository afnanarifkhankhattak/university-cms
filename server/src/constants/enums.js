export const ACADEMIC_STATUS = Object.freeze([
  'ACTIVE',
  'PROBATION',
  'SUSPENDED',
  'GRADUATED',
]);

export const GENDER_TYPES = Object.freeze(['MALE', 'FEMALE', 'OTHER']);

export const DEGREE_LEVELS = Object.freeze(['BS', 'MS', 'PHD', 'DIPLOMA']);

export const ENROLLMENT_STATUS = Object.freeze([
  'PENDING',
  'ENROLLED',
  'DROPPED',
  'REJECTED',
  'COMPLETED',
]);

export const EXAM_TYPES = Object.freeze([
  'QUIZ',
  'MIDTERM',
  'FINAL',
  'LAB',
  'ASSIGNMENT',
]);

export const FEE_CATEGORIES = Object.freeze([
  'TUITION',
  'HOSTEL',
  'EXAMINATION',
  'LIBRARY',
  'OTHER',
]);

export const FEE_STATUS = Object.freeze([
  'UNPAID',
  'PARTIALLY_PAID',
  'PAID',
  'OVERDUE',
]);

export const PAYMENT_METHODS = Object.freeze([
  'BANK_CHALLAN',
  'BANK_TRANSFER',
  'CASH_COUNTER',
  'OTHER',
]);

export const PAYMENT_VERIFICATION_STATUS = Object.freeze([
  'PENDING_VERIFICATION',
  'VERIFIED',
  'REJECTED',
]);

export const HOSTEL_GENDER_TYPES = Object.freeze(['MALE', 'FEMALE', 'MIXED']);

export const HOSTEL_STATUS = Object.freeze(['ACTIVE', 'MAINTENANCE', 'CLOSED']);

export const ROOM_TYPES = Object.freeze(['SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD']);

export const ROOM_STATUS = Object.freeze(['AVAILABLE', 'FULL', 'MAINTENANCE']);

export const HOSTEL_APPLICATION_STATUS = Object.freeze([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'ALLOCATED',
  'CANCELLED',
]);

export const ALLOCATION_STATUS = Object.freeze([
  'ACTIVE',
  'TRANSFERRED',
  'CANCELLED',
  'COMPLETED',
]);

export const TRANSFER_REQUEST_STATUS = Object.freeze([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
]);

export const COMPLAINT_CATEGORIES = Object.freeze([
  'ELECTRICAL',
  'PLUMBING',
  'FURNITURE',
  'CLEANLINESS',
  'INTERNET',
  'DISCIPLINE',
  'OTHER',
]);

export const COMPLAINT_PRIORITY = Object.freeze(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const COMPLAINT_STATUS = Object.freeze([
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
]);

export const MAINTENANCE_STATUS = Object.freeze([
  'PENDING',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]);

export const SLEEP_SCHEDULES = Object.freeze(['EARLY_BIRD', 'MODERATE', 'NIGHT_OWL']);
export const STUDY_HABITS = Object.freeze(['QUIET_INDIVIDUAL', 'GROUP_STUDY', 'FLEXIBLE']);
export const CLEANLINESS_LEVELS = Object.freeze(['STRICT', 'MODERATE', 'RELAXED']);
export const NOISE_TOLERANCES = Object.freeze(['LOW', 'MEDIUM', 'HIGH']);
export const GUEST_PREFERENCES = Object.freeze(['NO_GUESTS', 'OCCASIONAL', 'OPEN']);
export const SMOKING_STATUSES = Object.freeze(['NON_SMOKER', 'SMOKER']);
export const VOTE_STATUSES = Object.freeze(['ACTIVE', 'WITHDRAWN', 'MATCHED']);

export const NOTIFICATION_MODULES = Object.freeze([
  'HOSTEL',
  'ACADEMIC',
  'FEE',
  'SYSTEM',
]);

export const GRADE_SCALE = Object.freeze([
  { minPercent: 85, grade: 'A', gpaPoints: 4.0 },
  { minPercent: 80, grade: 'A-', gpaPoints: 3.7 },
  { minPercent: 75, grade: 'B+', gpaPoints: 3.3 },
  { minPercent: 70, grade: 'B', gpaPoints: 3.0 },
  { minPercent: 65, grade: 'B-', gpaPoints: 2.7 },
  { minPercent: 60, grade: 'C+', gpaPoints: 2.3 },
  { minPercent: 55, grade: 'C', gpaPoints: 2.0 },
  { minPercent: 50, grade: 'D', gpaPoints: 1.0 },
  { minPercent: 0, grade: 'F', gpaPoints: 0.0 },
]);