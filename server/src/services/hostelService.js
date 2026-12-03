import mongoose from 'mongoose';
import { Hostel } from '../models/Hostel.js';
import { Room } from '../models/Room.js';
import { Semester } from '../models/Semester.js';
import { Student } from '../models/Student.js';
import { HostelApplication } from '../models/HostelApplication.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

export const resolveActiveSemesterId = async (providedSemesterId) => {
  if (providedSemesterId) {
    ensureObjectId(providedSemesterId, 'semester');
    const sem = await Semester.findById(providedSemesterId).lean();
    if (!sem) throw new ApiError(404, 'Semester not found.', 'SEMESTER_NOT_FOUND');
    return sem._id;
  }
  const current = await Semester.findOne({ isCurrent: true }).lean();
  if (current) return current._id;
  const latest = await Semester.findOne().sort({ startDate: -1 }).lean();
  if (!latest) throw new ApiError(400, 'No academic semester configured yet.', 'NO_SEMESTER');
  return latest._id;
};

export const listHostelsWithStats = async ({ search = '', status = '' } = {}) => {
  const filter = {};
  if (status) filter.status = status;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ code: regex }, { name: regex }, { location: regex }];
  }

  const hostels = await Hostel.find(filter).sort({ code: 1 }).lean();
  const hostelIds = hostels.map((h) => h._id);

  const rooms = await Room.find({ hostelId: { $in: hostelIds } }).lean();
  const statsByHostel = new Map();

  for (const room of rooms) {
    const key = room.hostelId.toString();
    if (!statsByHostel.has(key)) {
      statsByHostel.set(key, {
        roomCount: 0,
        totalBeds: 0,
        occupiedBeds: 0,
        availableBeds: 0,
      });
    }
    const stat = statsByHostel.get(key);
    const available = Math.max(0, room.capacity - room.occupiedBeds);
    stat.roomCount += 1;
    stat.totalBeds += room.capacity;
    stat.occupiedBeds += room.occupiedBeds;
    stat.availableBeds += available;
  }

  return hostels.map((h) => ({
    ...h,
    occupancy: statsByHostel.get(h._id.toString()) || {
      roomCount: 0,
      totalBeds: 0,
      occupiedBeds: 0,
      availableBeds: 0,
    },
  }));
};

export const createHostel = async (payload) => {
  try {
    return await Hostel.create(payload);
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'A hostel with that code or name already exists.', 'DUPLICATE_HOSTEL');
    }
    throw err;
  }
};

export const updateHostel = async (id, payload) => {
  ensureObjectId(id, 'hostel');
  const updated = await Hostel.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) throw new ApiError(404, 'Hostel not found.', 'NOT_FOUND');
  return updated;
};

export const listRooms = async ({ hostelId = '', roomType = '', status = '', search = '' } = {}) => {
  const filter = {};
  if (hostelId) {
    ensureObjectId(hostelId, 'hostel');
    filter.hostelId = hostelId;
  }
  if (roomType) filter.roomType = roomType;
  if (status) filter.status = status;
  if (search.trim()) {
    filter.roomNumber = new RegExp(search.trim(), 'i');
  }

  const rooms = await Room.find(filter)
    .populate('hostelId', 'code name genderType status')
    .sort({ roomNumber: 1 })
    .lean();

  return rooms.map((r) => ({
    ...r,
    availableBeds: Math.max(0, r.capacity - r.occupiedBeds),
  }));
};

export const createRoom = async (payload) => {
  ensureObjectId(payload.hostelId, 'hostel');
  const hostel = await Hostel.findById(payload.hostelId).lean();
  if (!hostel) throw new ApiError(404, 'Hostel not found.', 'HOSTEL_NOT_FOUND');

  try {
    const created = await Room.create({
      ...payload,
      occupiedBeds: 0,
      status: payload.status === 'MAINTENANCE' ? 'MAINTENANCE' : 'AVAILABLE',
    });
    const populated = await Room.findById(created._id)
      .populate('hostelId', 'code name genderType status')
      .lean();
    return {
      ...populated,
      availableBeds: Math.max(0, populated.capacity - populated.occupiedBeds),
    };
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Room number already exists in this hostel.', 'DUPLICATE_ROOM');
    }
    throw err;
  }
};

export const updateRoom = async (id, payload) => {
  ensureObjectId(id, 'room');
  const room = await Room.findById(id);
  if (!room) throw new ApiError(404, 'Room not found.', 'NOT_FOUND');

  if (payload.capacity !== undefined && payload.capacity < room.occupiedBeds) {
    throw new ApiError(
      400,
      `Cannot reduce room capacity (${payload.capacity}) below currently occupied beds (${room.occupiedBeds}).`,
      'CAPACITY_BELOW_OCCUPANCY'
    );
  }

  Object.assign(room, payload);
  if (room.status !== 'MAINTENANCE') {
    room.status = room.occupiedBeds >= room.capacity ? 'FULL' : 'AVAILABLE';
  }
  await room.save();

  const populated = await Room.findById(room._id)
    .populate('hostelId', 'code name genderType status')
    .lean();

  return {
    ...populated,
    availableBeds: Math.max(0, populated.capacity - populated.occupiedBeds),
  };
};

export const submitHostelApplication = async (studentId, payload) => {
  if (!studentId) {
    throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
  }
  const semesterId = await resolveActiveSemesterId(payload.semesterId);
  if (payload.preferredHostelId) {
    ensureObjectId(payload.preferredHostelId, 'hostel');
    const hostel = await Hostel.findById(payload.preferredHostelId).lean();
    if (!hostel) throw new ApiError(404, 'Preferred hostel not found.', 'HOSTEL_NOT_FOUND');
  }

  try {
    const appDoc = await HostelApplication.create({
      studentId,
      semesterId,
      preferredHostelId: payload.preferredHostelId || null,
      preferredRoomType: payload.preferredRoomType,
      reason: payload.reason,
      status: 'PENDING',
    });

    return HostelApplication.findById(appDoc._id)
      .populate('semesterId', 'name code')
      .populate('preferredHostelId', 'code name')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'You already have an active or pending hostel application for this semester.',
        'DUPLICATE_HOSTEL_APPLICATION'
      );
    }
    throw err;
  }
};

export const listMyHostelApplications = async (studentId) => {
  if (!studentId) return [];
  return HostelApplication.find({ studentId })
    .populate('semesterId', 'name code')
    .populate('preferredHostelId', 'code name')
    .sort({ createdAt: -1 })
    .lean();
};

export const listAllHostelApplications = async ({ status = '' } = {}) => {
  const filter = {};
  if (status) filter.status = status;

  return HostelApplication.find(filter)
    .populate({
      path: 'studentId',
      select: 'registrationNumber gender academicStatus userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('semesterId', 'name code')
    .populate('preferredHostelId', 'code name')
    .sort({ createdAt: -1 })
    .lean();
};

export const reviewHostelApplication = async (applicationId, reviewerUserId, { decision, decisionRemarks }) => {
  ensureObjectId(applicationId, 'application');
  const application = await HostelApplication.findById(applicationId).populate('studentId');
  if (!application) throw new ApiError(404, 'Hostel application not found.', 'NOT_FOUND');

  if (application.status !== 'PENDING') {
    throw new ApiError(
      400,
      `Cannot review an application that is already ${application.status}.`,
      'INVALID_APPLICATION_STATE'
    );
  }

  application.status = decision;
  application.reviewedBy = reviewerUserId;
  application.reviewedAt = new Date();
  application.decisionRemarks = decisionRemarks || '';
  await application.save();

  if (application.studentId?.userId) {
    await Notification.create({
      recipientUserId: application.studentId.userId,
      senderUserId: reviewerUserId,
      module: 'HOSTEL',
      title: `Hostel Application ${decision}`,
      message:
        decision === 'APPROVED'
          ? `Your hostel application was approved. ${decisionRemarks ? `Remarks: ${decisionRemarks}` : 'Room allocation will follow based on bed availability.'}`
          : `Your hostel application was rejected. ${decisionRemarks ? `Reason: ${decisionRemarks}` : ''}`,
      relatedEntityType: 'HostelApplication',
      relatedEntityId: application._id,
    });
  }

  return application.toObject();
};

export const getStudentByIdSafe = async (studentId) => {
  ensureObjectId(studentId, 'student');
  const student = await Student.findById(studentId).lean();
  if (!student) throw new ApiError(404, 'Student not found.', 'STUDENT_NOT_FOUND');
  return student;
};