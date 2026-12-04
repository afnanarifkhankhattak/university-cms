import mongoose from 'mongoose';
import { Room } from '../models/Room.js';
import { Student } from '../models/Student.js';
import { HostelApplication } from '../models/HostelApplication.js';
import { RoomAllocation } from '../models/RoomAllocation.js';
import { RoomTransferRequest } from '../models/RoomTransferRequest.js';
import { Notification } from '../models/Notification.js';
import { resolveActiveSemesterId } from './hostelService.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

const resolveStudentRecord = async (studentIdentifier, session) => {
  const cleaned = String(studentIdentifier || '').trim();
  if (!cleaned) {
    throw new ApiError(400, 'Student roll/registration number is required.', 'STUDENT_REQUIRED');
  }

  if (mongoose.Types.ObjectId.isValid(cleaned) && /^[a-f\d]{24}$/i.test(cleaned)) {
    const byId = await Student.findById(cleaned).session(session);
    if (byId) return byId;
  }

  const byRegNo = await Student.findOne({
    registrationNumber: cleaned.toUpperCase(),
  }).session(session);

  if (!byRegNo) {
    throw new ApiError(
      404,
      `No student found with roll/registration number "${cleaned.toUpperCase()}".`,
      'STUDENT_NOT_FOUND'
    );
  }

  return byRegNo;
};

export const allocateRoomTransactional = async (adminUserId, payload) => {
  ensureObjectId(payload.roomId, 'room');
  if (payload.applicationId) {
    ensureObjectId(payload.applicationId, 'application');
  }

  const session = await mongoose.startSession();
  try {
    let createdAllocation;

    await session.withTransaction(async () => {
      const student = await resolveStudentRecord(payload.studentId, session);

      const existingActive = await RoomAllocation.findOne({
        studentId: student._id,
        status: 'ACTIVE',
      }).session(session);
      if (existingActive) {
        throw new ApiError(
          409,
          'Student already has an active room allocation. Cancel or transfer it first.',
          'DUPLICATE_ACTIVE_ALLOCATION'
        );
      }

      const room = await Room.findById(payload.roomId).session(session);
      if (!room) {
        throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
      }
      if (room.status === 'MAINTENANCE') {
        throw new ApiError(400, 'Room is under maintenance and cannot be allocated.', 'ROOM_MAINTENANCE');
      }
      if (payload.bedNumber > room.capacity) {
        throw new ApiError(
          400,
          `Bed #${payload.bedNumber} exceeds room capacity (${room.capacity}).`,
          'INVALID_BED_NUMBER'
        );
      }

      const bedTaken = await RoomAllocation.findOne({
        roomId: room._id,
        bedNumber: payload.bedNumber,
        status: 'ACTIVE',
      }).session(session);
      if (bedTaken) {
        throw new ApiError(
          409,
          `Bed #${payload.bedNumber} in room ${room.roomNumber} is already occupied.`,
          'BED_ALREADY_OCCUPIED'
        );
      }

      const updatedRoom = await Room.findOneAndUpdate(
        {
          _id: room._id,
          status: { $ne: 'MAINTENANCE' },
          $expr: { $lt: ['$occupiedBeds', '$capacity'] },
        },
        { $inc: { occupiedBeds: 1 } },
        { new: true, session }
      );

      if (!updatedRoom) {
        throw new ApiError(409, 'Room is already at full capacity.', 'ROOM_FULL');
      }

      const semesterId = await resolveActiveSemesterId(payload.semesterId);

      const [allocation] = await RoomAllocation.create(
        [
          {
            studentId: student._id,
            roomId: room._id,
            semesterId,
            applicationId: payload.applicationId || null,
            bedNumber: payload.bedNumber,
            status: 'ACTIVE',
            allocatedBy: adminUserId,
          },
        ],
        { session }
      );

      if (payload.applicationId) {
        await HostelApplication.findByIdAndUpdate(
          payload.applicationId,
          { status: 'ALLOCATED', reviewedBy: adminUserId, reviewedAt: new Date() },
          { session }
        );
      }

      if (student.userId) {
        await Notification.create(
          [
            {
              userId: student.userId,
              title: 'Hostel Room Allocated',
              message: `You have been allocated Bed #${payload.bedNumber} in Room ${room.roomNumber}.`,
              type: 'HOSTEL',
            },
          ],
          { session }
        );
      }

      createdAllocation = allocation;
    });

    return createdAllocation;
  } finally {
    await session.endSession();
  }
};

export const cancelAllocationTransactional = async (adminUserId, allocationId, { endReason } = {}) => {
  ensureObjectId(allocationId, 'allocation');

  const session = await mongoose.startSession();
  try {
    let updatedAllocation;

    await session.withTransaction(async () => {
      const allocation = await RoomAllocation.findById(allocationId).session(session);
      if (!allocation) {
        throw new ApiError(404, 'Allocation not found.', 'ALLOCATION_NOT_FOUND');
      }
      if (allocation.status !== 'ACTIVE') {
        throw new ApiError(400, 'Only active allocations can be cancelled.', 'ALLOCATION_NOT_ACTIVE');
      }

      allocation.status = 'CANCELLED';
      allocation.endedAt = new Date();
      allocation.endReason = endReason || 'Allocation cancelled by hostel administrator';
      await allocation.save({ session });

      await Room.findOneAndUpdate(
        { _id: allocation.roomId, occupiedBeds: { $gt: 0 } },
        { $inc: { occupiedBeds: -1 } },
        { session }
      );

      const student = await Student.findById(allocation.studentId).lean().session(session);
      if (student?.userId) {
        await Notification.create(
          [
            {
              userId: student.userId,
              title: 'Hostel Allocation Cancelled',
              message: `Your allocation for Bed #${allocation.bedNumber} has been cancelled.`,
              type: 'HOSTEL',
            },
          ],
          { session }
        );
      }

      updatedAllocation = allocation;
    });

    return updatedAllocation;
  } finally {
    await session.endSession();
  }
};

export const listAllocations = async ({ status = '' } = {}) => {
  const filter = {};
  if (status) filter.status = status;

  return RoomAllocation.find(filter)
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate({
      path: 'roomId',
      select: 'roomNumber roomType capacity occupiedBeds hostelId',
      populate: { path: 'hostelId', select: 'code name' },
    })
    .populate('semesterId', 'name code')
    .sort({ createdAt: -1 })
    .lean();
};

export const getMyAllocations = async (studentId) => {
  if (!studentId) return [];
  ensureObjectId(studentId, 'student');

  return RoomAllocation.find({ studentId })
    .populate({
      path: 'roomId',
      select: 'roomNumber roomType floor capacity occupiedBeds hostelId',
      populate: { path: 'hostelId', select: 'code name location' },
    })
    .populate('semesterId', 'name code')
    .sort({ createdAt: -1 })
    .lean();
};

export const submitTransferRequest = async (studentId, payload) => {
  if (!studentId) {
    throw new ApiError(400, 'Student profile not found for current user.', 'STUDENT_PROFILE_MISSING');
  }
  ensureObjectId(studentId, 'student');

  const activeAlloc = await RoomAllocation.findOne({ studentId, status: 'ACTIVE' }).lean();
  if (!activeAlloc) {
    throw new ApiError(
      400,
      'You must have an active room allocation before requesting a room transfer.',
      'NO_ACTIVE_ALLOCATION'
    );
  }

  const pendingExists = await RoomTransferRequest.findOne({
    studentId,
    status: 'PENDING',
  }).lean();
  if (pendingExists) {
    throw new ApiError(
      409,
      'You already have a pending room transfer request.',
      'DUPLICATE_PENDING_TRANSFER'
    );
  }

  if (payload.requestedHostelId) ensureObjectId(payload.requestedHostelId, 'requested hostel');
  if (payload.requestedRoomId) ensureObjectId(payload.requestedRoomId, 'requested room');

  return RoomTransferRequest.create({
    studentId,
    currentAllocationId: activeAlloc._id,
    currentRoomId: activeAlloc.roomId,
    requestedHostelId: payload.requestedHostelId || null,
    requestedRoomId: payload.requestedRoomId || null,
    reason: payload.reason,
    status: 'PENDING',
  });
};

export const listMyTransferRequests = async (studentId) => {
  if (!studentId) return [];
  ensureObjectId(studentId, 'student');

  return RoomTransferRequest.find({ studentId })
    .populate('currentRoomId', 'roomNumber roomType')
    .populate('requestedHostelId', 'code name')
    .populate('requestedRoomId', 'roomNumber roomType')
    .sort({ createdAt: -1 })
    .lean();
};

export const listAllTransferRequests = async ({ status = '' } = {}) => {
  const filter = {};
  if (status) filter.status = status;

  return RoomTransferRequest.find(filter)
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('currentRoomId', 'roomNumber roomType')
    .populate('requestedHostelId', 'code name')
    .populate('requestedRoomId', 'roomNumber roomType')
    .sort({ createdAt: -1 })
    .lean();
};

export const reviewTransferRequestTransactional = async (adminUserId, requestId, payload) => {
  ensureObjectId(requestId, 'transfer request');

  const session = await mongoose.startSession();
  try {
    let resultRequest;

    await session.withTransaction(async () => {
      const transferReq = await RoomTransferRequest.findById(requestId).session(session);
      if (!transferReq) {
        throw new ApiError(404, 'Transfer request not found.', 'TRANSFER_NOT_FOUND');
      }
      if (transferReq.status !== 'PENDING') {
        throw new ApiError(400, 'Transfer request has already been reviewed.', 'TRANSFER_ALREADY_REVIEWED');
      }

      if (payload.decision === 'REJECTED') {
        transferReq.status = 'REJECTED';
        transferReq.reviewedBy = adminUserId;
        transferReq.reviewedAt = new Date();
        transferReq.decisionRemarks = payload.decisionRemarks || '';
        await transferReq.save({ session });
        resultRequest = transferReq;
        return;
      }

      const targetRoomId = payload.targetRoomId || transferReq.requestedRoomId;
      if (!targetRoomId) {
        throw new ApiError(400, 'Target room is required to approve transfer.', 'TARGET_ROOM_REQUIRED');
      }
      ensureObjectId(targetRoomId, 'target room');

      const targetRoom = await Room.findById(targetRoomId).session(session);
      if (!targetRoom) {
        throw new ApiError(404, 'Target room not found.', 'ROOM_NOT_FOUND');
      }
      if (targetRoom.status === 'MAINTENANCE') {
        throw new ApiError(400, 'Target room is under maintenance.', 'ROOM_MAINTENANCE');
      }

      const bedNumber = Number(payload.targetBedNumber || 1);
      if (bedNumber > targetRoom.capacity) {
        throw new ApiError(
          400,
          `Bed #${bedNumber} exceeds target room capacity (${targetRoom.capacity}).`,
          'INVALID_BED_NUMBER'
        );
      }

      const oldAllocation = await RoomAllocation.findById(transferReq.currentAllocationId).session(session);
      if (!oldAllocation || oldAllocation.status !== 'ACTIVE') {
        throw new ApiError(400, 'Current active allocation is no longer active.', 'NO_ACTIVE_ALLOCATION');
      }

      const bedOccupied = await RoomAllocation.findOne({
        roomId: targetRoom._id,
        bedNumber,
        status: 'ACTIVE',
      }).session(session);
      if (bedOccupied) {
        throw new ApiError(
          409,
          `Bed #${bedNumber} in room ${targetRoom.roomNumber} is already occupied.`,
          'BED_ALREADY_OCCUPIED'
        );
      }

      const updatedTargetRoom = await Room.findOneAndUpdate(
        {
          _id: targetRoom._id,
          status: { $ne: 'MAINTENANCE' },
          $expr: { $lt: ['$occupiedBeds', '$capacity'] },
        },
        { $inc: { occupiedBeds: 1 } },
        { new: true, session }
      );
      if (!updatedTargetRoom) {
        throw new ApiError(409, 'Target room has no available beds.', 'ROOM_FULL');
      }

      oldAllocation.status = 'TRANSFERRED';
      oldAllocation.endedAt = new Date();
      oldAllocation.endReason = `Transferred to Room ${targetRoom.roomNumber} Bed #${bedNumber}`;
      await oldAllocation.save({ session });

      await Room.findOneAndUpdate(
        { _id: oldAllocation.roomId, occupiedBeds: { $gt: 0 } },
        { $inc: { occupiedBeds: -1 } },
        { session }
      );

      await RoomAllocation.create(
        [
          {
            studentId: transferReq.studentId,
            roomId: targetRoom._id,
            semesterId: oldAllocation.semesterId,
            bedNumber,
            status: 'ACTIVE',
            allocatedBy: adminUserId,
          },
        ],
        { session }
      );

      transferReq.status = 'APPROVED';
      transferReq.reviewedBy = adminUserId;
      transferReq.reviewedAt = new Date();
      transferReq.decisionRemarks = payload.decisionRemarks || '';
      await transferReq.save({ session });

      const student = await Student.findById(transferReq.studentId).lean().session(session);
      if (student?.userId) {
        await Notification.create(
          [
            {
              userId: student.userId,
              title: 'Room Transfer Approved',
              message: `Your room transfer to Room ${targetRoom.roomNumber}, Bed #${bedNumber} has been approved.`,
              type: 'HOSTEL',
            },
          ],
          { session }
        );
      }

      resultRequest = transferReq;
    });

    return resultRequest;
  } finally {
    await session.endSession();
  }
};