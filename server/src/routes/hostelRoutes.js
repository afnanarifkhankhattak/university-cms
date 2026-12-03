import { Router } from 'express';
import {
  getAllocations,
  getAllApplications,
  getAllTransferRequests,
  getComplaints,
  getHostelDashboard,
  getHostelReports,
  getHostels,
  getMaintenance,
  getMyApplications,
  getRecommendations,
  getRoommatePref,
  getRooms,
  getStudentAllocations,
  getStudentComplaints,
  getStudentTransferRequests,
  patchApplicationDecision,
  patchCancelAllocation,
  patchComplaint,
  patchHostel,
  patchMaintenance,
  patchRoom,
  patchTransferDecision,
  postComplaint,
  postHostel,
  postHostelApplication,
  postMaintenance,
  postRoom,
  postRoomAllocation,
  postRoommateVote,
  postTransferRequest,
  putRoommatePref,
} from '../controllers/hostelController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { ROLES } from '../constants/roles.js';
import {
  allocateRoomSchema,
  cancelAllocationSchema,
  castRoommateVoteSchema,
  createComplaintSchema,
  createHostelApplicationSchema,
  createHostelSchema,
  createMaintenanceSchema,
  createRoomSchema,
  createTransferRequestSchema,
  reviewHostelApplicationSchema,
  reviewTransferRequestSchema,
  updateComplaintStatusSchema,
  updateHostelSchema,
  updateMaintenanceSchema,
  updateRoomSchema,
  upsertRoommatePreferenceSchema,
} from '../validators/hostelValidator.js';

const router = Router();

router.use(protect);

// Hostels & Rooms
router.get('/hostels', getHostels);
router.post('/hostels', authorize(ROLES.HOSTEL_ADMIN), validateBody(createHostelSchema), postHostel);
router.patch(
  '/hostels/:id',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(updateHostelSchema),
  patchHostel
);

router.get('/rooms', getRooms);
router.post('/rooms', authorize(ROLES.HOSTEL_ADMIN), validateBody(createRoomSchema), postRoom);
router.patch('/rooms/:id', authorize(ROLES.HOSTEL_ADMIN), validateBody(updateRoomSchema), patchRoom);

// Hostel Applications
router.post(
  '/hostel-applications',
  authorize(ROLES.STUDENT),
  validateBody(createHostelApplicationSchema),
  postHostelApplication
);
router.get('/hostel-applications/my', authorize(ROLES.STUDENT), getMyApplications);
router.get('/hostel-applications', authorize(ROLES.HOSTEL_ADMIN), getAllApplications);
router.patch(
  '/hostel-applications/:id/decision',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(reviewHostelApplicationSchema),
  patchApplicationDecision
);

// Room Allocations & Transfers
router.get('/room-allocations', authorize(ROLES.HOSTEL_ADMIN), getAllocations);
router.post(
  '/room-allocations',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(allocateRoomSchema),
  postRoomAllocation
);
router.get('/room-allocations/my', authorize(ROLES.STUDENT), getStudentAllocations);
router.patch(
  '/room-allocations/:id/cancel',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(cancelAllocationSchema),
  patchCancelAllocation
);

router.post(
  '/room-transfers',
  authorize(ROLES.STUDENT),
  validateBody(createTransferRequestSchema),
  postTransferRequest
);
router.get('/room-transfers/my', authorize(ROLES.STUDENT), getStudentTransferRequests);
router.get('/room-transfers', authorize(ROLES.HOSTEL_ADMIN), getAllTransferRequests);
router.patch(
  '/room-transfers/:id/decision',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(reviewTransferRequestSchema),
  patchTransferDecision
);

// Complaints & Maintenance
router.post(
  '/complaints',
  authorize(ROLES.STUDENT),
  validateBody(createComplaintSchema),
  postComplaint
);
router.get('/complaints/my', authorize(ROLES.STUDENT), getStudentComplaints);
router.get('/complaints', authorize(ROLES.HOSTEL_ADMIN), getComplaints);
router.patch(
  '/complaints/:id/status',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(updateComplaintStatusSchema),
  patchComplaint
);

router.get('/maintenance', authorize(ROLES.HOSTEL_ADMIN), getMaintenance);
router.post(
  '/maintenance',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(createMaintenanceSchema),
  postMaintenance
);
router.patch(
  '/maintenance/:id',
  authorize(ROLES.HOSTEL_ADMIN),
  validateBody(updateMaintenanceSchema),
  patchMaintenance
);

// Rule-Based Roommate Preferences, Recommendations & Votes
router.get('/roommates/preferences', authorize(ROLES.STUDENT), getRoommatePref);
router.put(
  '/roommates/preferences',
  authorize(ROLES.STUDENT),
  validateBody(upsertRoommatePreferenceSchema),
  putRoommatePref
);
router.get(
  '/roommates/recommendations',
  authorize(ROLES.STUDENT, ROLES.HOSTEL_ADMIN),
  getRecommendations
);
router.post(
  '/roommates/votes',
  authorize(ROLES.STUDENT),
  validateBody(castRoommateVoteSchema),
  postRoommateVote
);

// Hostel Dashboard & Reports
router.get('/dashboard/hostel', authorize(ROLES.HOSTEL_ADMIN), getHostelDashboard);
router.get('/reports/hostel', authorize(ROLES.HOSTEL_ADMIN), getHostelReports);

export default router;