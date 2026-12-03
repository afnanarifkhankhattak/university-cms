import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { MaintenanceRequest } from '../models/MaintenanceRequest.js';
import { RoomAllocation } from '../models/RoomAllocation.js';
import { Student } from '../models/Student.js';
import { Hostel } from '../models/Hostel.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

export const submitComplaint = async (studentId, payload) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');

  let hostelId = payload.hostelId;
  let roomId = payload.roomId || null;

  if (!hostelId) {
    const activeAlloc = await RoomAllocation.findOne({ studentId, status: 'ACTIVE' }).lean();
    if (!activeAlloc) {
      throw new ApiError(
        400,
        'Please select a hostel or hold an active room allocation before submitting a complaint.',
        'HOSTEL_REQUIRED'
      );
    }
    hostelId = activeAlloc.hostelId;
    roomId = roomId || activeAlloc.roomId;
  } else {
    ensureObjectId(hostelId, 'hostel');
    const hostel = await Hostel.findById(hostelId).lean();
    if (!hostel) throw new ApiError(404, 'Hostel not found.', 'HOSTEL_NOT_FOUND');
  }

  if (roomId) ensureObjectId(roomId, 'room');

  const created = await Complaint.create({
    studentId,
    hostelId,
    roomId,
    subject: payload.subject,
    description: payload.description,
    category: payload.category,
    priority: payload.priority,
    status: 'OPEN',
  });

  return Complaint.findById(created._id)
    .populate('hostelId', 'code name')
    .populate('roomId', 'roomNumber')
    .lean();
};

export const listMyComplaints = async (studentId) => {
  if (!studentId) return [];
  return Complaint.find({ studentId })
    .populate('hostelId', 'code name')
    .populate('roomId', 'roomNumber')
    .sort({ createdAt: -1 })
    .lean();
};

export const listAllComplaints = async ({ status = '', priority = '' } = {}) => {
  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  return Complaint.find(filter)
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('hostelId', 'code name')
    .populate('roomId', 'roomNumber')
    .sort({ createdAt: -1 })
    .lean();
};

export const updateComplaintStatus = async (complaintId, adminUserId, payload) => {
  ensureObjectId(complaintId, 'complaint');
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) throw new ApiError(404, 'Complaint not found.', 'NOT_FOUND');

  complaint.status = payload.status;
  complaint.resolutionNotes = payload.resolutionNotes ?? complaint.resolutionNotes;
  complaint.handledBy = adminUserId;
  if (payload.status === 'RESOLVED' || payload.status === 'CLOSED') {
    complaint.resolvedAt = new Date();
  }
  await complaint.save();

  let maintenanceOrder = null;
  if (payload.createMaintenanceOrder) {
    maintenanceOrder = await MaintenanceRequest.create({
      complaintId: complaint._id,
      hostelId: complaint.hostelId,
      roomId: complaint.roomId,
      title: `Maintenance: ${complaint.subject}`,
      description: complaint.description,
      assignedToName: payload.assignedToName || '',
      assignedBy: adminUserId,
      priority: complaint.priority,
      status: payload.assignedToName ? 'ASSIGNED' : 'PENDING',
    });
  }

  const student = await Student.findById(complaint.studentId).lean();
  if (student?.userId) {
    await Notification.create({
      recipientUserId: student.userId,
      senderUserId: adminUserId,
      module: 'HOSTEL',
      title: `Complaint Status: ${complaint.status}`,
      message: `Your complaint "${complaint.subject}" is now ${complaint.status.replaceAll('_', ' ')}.${complaint.resolutionNotes ? ` Notes: ${complaint.resolutionNotes}` : ''}`,
      relatedEntityType: 'Complaint',
      relatedEntityId: complaint._id,
    });
  }

  return { complaint: complaint.toObject(), maintenanceOrder };
};

export const listMaintenanceRequests = async () => {
  return MaintenanceRequest.find()
    .populate('hostelId', 'code name')
    .populate('roomId', 'roomNumber')
    .sort({ createdAt: -1 })
    .lean();
};

export const createMaintenanceRequest = async (adminUserId, payload) => {
  ensureObjectId(payload.hostelId, 'hostel');
  if (payload.roomId) ensureObjectId(payload.roomId, 'room');
  if (payload.complaintId) ensureObjectId(payload.complaintId, 'complaint');

  const created = await MaintenanceRequest.create({
    ...payload,
    assignedBy: adminUserId,
    status: payload.assignedToName ? 'ASSIGNED' : 'PENDING',
  });

  return MaintenanceRequest.findById(created._id)
    .populate('hostelId', 'code name')
    .populate('roomId', 'roomNumber')
    .lean();
};

export const updateMaintenanceRequest = async (id, payload) => {
  ensureObjectId(id, 'maintenance request');
  const reqDoc = await MaintenanceRequest.findById(id);
  if (!reqDoc) throw new ApiError(404, 'Maintenance request not found.', 'NOT_FOUND');

  if (payload.assignedToName !== undefined) reqDoc.assignedToName = payload.assignedToName;
  if (payload.workNotes !== undefined) reqDoc.workNotes = payload.workNotes;
  if (payload.status !== undefined) {
    reqDoc.status = payload.status;
    if (payload.status === 'COMPLETED') {
      reqDoc.completedAt = new Date();
    }
  }
  await reqDoc.save();
  return reqDoc.toObject();
};