import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  createHostel,
  createRoom,
  listAllHostelApplications,
  listHostelsWithStats,
  listMyHostelApplications,
  listRooms,
  reviewHostelApplication,
  submitHostelApplication,
  updateHostel,
  updateRoom,
} from '../services/hostelService.js';
import {
  allocateRoomTransactional,
  cancelAllocationTransactional,
  getMyAllocations,
  listAllocations,
  listAllTransferRequests,
  listMyTransferRequests,
  reviewTransferRequestTransactional,
  submitTransferRequest,
} from '../services/allocationService.js';
import {
  createMaintenanceRequest,
  listAllComplaints,
  listMaintenanceRequests,
  listMyComplaints,
  submitComplaint,
  updateComplaintStatus,
  updateMaintenanceRequest,
} from '../services/complaintService.js';
import {
  castRoommateVote,
  getMyRoommatePreference,
  getRoommateRecommendations,
  upsertMyRoommatePreference,
} from '../services/roommateService.js';
import {
  getHostelDashboardData,
  getHostelReportsData,
} from '../services/hostelDashboardService.js';

export const getHostels = asyncHandler(async (req, res) => {
  const hostels = await listHostelsWithStats(req.query);
  res.status(200).json(new ApiResponse('Hostels fetched.', { hostels }));
});

export const postHostel = asyncHandler(async (req, res) => {
  const hostel = await createHostel(req.body);
  res.status(201).json(new ApiResponse('Hostel created.', { hostel }));
});

export const patchHostel = asyncHandler(async (req, res) => {
  const hostel = await updateHostel(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Hostel updated.', { hostel }));
});

export const getRooms = asyncHandler(async (req, res) => {
  const rooms = await listRooms(req.query);
  res.status(200).json(new ApiResponse('Rooms fetched.', { rooms }));
});

export const postRoom = asyncHandler(async (req, res) => {
  const room = await createRoom(req.body);
  res.status(201).json(new ApiResponse('Room created.', { room }));
});

export const patchRoom = asyncHandler(async (req, res) => {
  const room = await updateRoom(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Room updated.', { room }));
});

export const postHostelApplication = asyncHandler(async (req, res) => {
  const application = await submitHostelApplication(req.user.studentId, req.body);
  res.status(201).json(new ApiResponse('Hostel application submitted.', { application }));
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await listMyHostelApplications(req.user.studentId);
  res.status(200).json(new ApiResponse('My hostel applications fetched.', { applications }));
});

export const getAllApplications = asyncHandler(async (req, res) => {
  const applications = await listAllHostelApplications(req.query);
  res.status(200).json(new ApiResponse('Hostel applications fetched.', { applications }));
});

export const patchApplicationDecision = asyncHandler(async (req, res) => {
  const application = await reviewHostelApplication(req.params.id, req.user._id, req.body);
  res.status(200).json(new ApiResponse('Application decision recorded.', { application }));
});

export const postRoomAllocation = asyncHandler(async (req, res) => {
  const allocation = await allocateRoomTransactional(req.user._id, req.body);
  res.status(201).json(new ApiResponse('Room allocated atomically.', { allocation }));
});

export const getAllocations = asyncHandler(async (req, res) => {
  const allocations = await listAllocations(req.query);
  res.status(200).json(new ApiResponse('Room allocations fetched.', { allocations }));
});

export const getStudentAllocations = asyncHandler(async (req, res) => {
  const data = await getMyAllocations(req.user.studentId);
  res.status(200).json(new ApiResponse('My room allocations fetched.', data));
});

export const patchCancelAllocation = asyncHandler(async (req, res) => {
  const allocation = await cancelAllocationTransactional(req.params.id, req.user._id, req.body);
  res.status(200).json(new ApiResponse('Allocation cancelled and bed released.', { allocation }));
});

export const postTransferRequest = asyncHandler(async (req, res) => {
  const transfer = await submitTransferRequest(req.user.studentId, req.body);
  res.status(201).json(new ApiResponse('Room transfer request submitted.', { transfer }));
});

export const getStudentTransferRequests = asyncHandler(async (req, res) => {
  const transfers = await listMyTransferRequests(req.user.studentId);
  res.status(200).json(new ApiResponse('My transfer requests fetched.', { transfers }));
});

export const getAllTransferRequests = asyncHandler(async (req, res) => {
  const transfers = await listAllTransferRequests();
  res.status(200).json(new ApiResponse('Transfer requests fetched.', { transfers }));
});

export const patchTransferDecision = asyncHandler(async (req, res) => {
  const transfer = await reviewTransferRequestTransactional(
    req.params.id,
    req.user._id,
    req.body
  );
  res.status(200).json(new ApiResponse('Transfer decision processed.', { transfer }));
});

export const postComplaint = asyncHandler(async (req, res) => {
  const complaint = await submitComplaint(req.user.studentId, req.body);
  res.status(201).json(new ApiResponse('Complaint submitted.', { complaint }));
});

export const getStudentComplaints = asyncHandler(async (req, res) => {
  const complaints = await listMyComplaints(req.user.studentId);
  res.status(200).json(new ApiResponse('My complaints fetched.', { complaints }));
});

export const getComplaints = asyncHandler(async (req, res) => {
  const complaints = await listAllComplaints(req.query);
  res.status(200).json(new ApiResponse('Complaints fetched.', { complaints }));
});

export const patchComplaint = asyncHandler(async (req, res) => {
  const result = await updateComplaintStatus(req.params.id, req.user._id, req.body);
  res.status(200).json(new ApiResponse('Complaint updated.', result));
});

export const getMaintenance = asyncHandler(async (req, res) => {
  const requests = await listMaintenanceRequests();
  res.status(200).json(new ApiResponse('Maintenance requests fetched.', { requests }));
});

export const postMaintenance = asyncHandler(async (req, res) => {
  const request = await createMaintenanceRequest(req.user._id, req.body);
  res.status(201).json(new ApiResponse('Maintenance request created.', { request }));
});

export const patchMaintenance = asyncHandler(async (req, res) => {
  const request = await updateMaintenanceRequest(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Maintenance request updated.', { request }));
});

export const getRoommatePref = asyncHandler(async (req, res) => {
  const data = await getMyRoommatePreference(req.user.studentId, req.query.semesterId);
  res.status(200).json(new ApiResponse('Roommate preference fetched.', data));
});

export const putRoommatePref = asyncHandler(async (req, res) => {
  const preference = await upsertMyRoommatePreference(req.user.studentId, req.body);
  res.status(200).json(new ApiResponse('Roommate preferences saved.', { preference }));
});

export const getRecommendations = asyncHandler(async (req, res) => {
  const data = await getRoommateRecommendations(req.user, req.query.semesterId);
  res.status(200).json(new ApiResponse('Rule-based roommate recommendations computed.', data));
});

export const postRoommateVote = asyncHandler(async (req, res) => {
  const vote = await castRoommateVote(req.user.studentId, req.body);
  res.status(201).json(new ApiResponse('Roommate vote recorded.', { vote }));
});

export const getHostelDashboard = asyncHandler(async (req, res) => {
  const data = await getHostelDashboardData();
  res.status(200).json(new ApiResponse('Hostel dashboard metrics fetched.', data));
});

export const getHostelReports = asyncHandler(async (req, res) => {
  const data = await getHostelReportsData();
  res.status(200).json(new ApiResponse('Hostel reports generated.', data));
});