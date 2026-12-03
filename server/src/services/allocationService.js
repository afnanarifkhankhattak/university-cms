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

export const allocateRoomTransactional = async (adminUserId, payload) => {
  ensureObjectId(payload.studentId, 'student');
  ensureObjectId(payload.roomId, 'room');
  if (payload.applicationId) {
    ensureObjectId(payload.applicationId, 'application');
  }

  const session = await mongoose.startSession();
  try {
    let createdAllocation;

    await session.withTransaction(async () => {
      const student = await Student.findById(payload.studentId).session(session);
      if (!student) {
        throw new ApiError(404, 'Student record not found.', 'STUDENT_NOT_FOUND');
      }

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

      // Atomic conditional increment preventing capacity race conditions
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
        throw new ApiError(409, 'Room has reached full bed capacity.', 'ROOM_FULL');
      }

      if (updatedRoom.occupiedBeds >= updatedRoom.capacity) {
        updatedRoom.status = 'FULL';
        await updatedRoom.save({ session });
      }

      const semesterId = await resolveActiveSemesterId(payload.semesterId);

      let linkedApplication = null;
      if (payload.applicationId) {
        linkedApplication = await HostelApplication.findById(payload.applicationId).session(session);
        if (!linkedApplication) {
          throw new ApiError(404, 'Linked hostel application not found.', 'APPLICATION_NOT_FOUND');
        }
        if (linkedApplication.status === 'REJECTED' || linkedApplication.status === 'CANCELLED') {
          throw new ApiError(
            400,
            `Cannot allocate against a ${linkedApplication.status} application.`,
            'INVALID_APPLICATION_STATE'
          );
        }
        linkedApplication.status = 'ALLOCATED';
        await linkedApplication.save({ session });
      } else {
        const approvedApp = await HostelApplication.findOne({
          studentId: student._id,
          semesterId,
          status: 'APPROVED',
        }).session(session);
        if (approvedApp) {
          approvedApp.status = 'ALLOCATED';
          await approvedApp.save({ session });
          linkedApplication = approvedApp;
        }
      }

      const [allocation] = await RoomAllocation.create(
        [
          {
            studentId: student._id,
            hostelId: updatedRoom.hostelId,
            roomId: updatedRoom._id,
            bedNumber: payload.bedNumber,
            applicationId: linkedApplication?._id || null,
            semesterId,
            status: 'ACTIVE',
            allocatedBy: adminUserId,
            allocatedAt: new Date(),
          },
        ],
        { session }
      );

      if (student.userId) {
        await Notification.create(
          [
            {
              recipientUserId: student.userId,
              senderUserId: adminUserId,
              module: 'HOSTEL',
              title: 'Hostel Room Allocated',
              message: `You have been allocated Room ${updatedRoom.roomNumber}, Bed #${payload.bedNumber}.`,
              relatedEntityType: 'RoomAllocation',
              relatedEntityId: allocation._id,
            },
          ],
          { session }
        );
      }

      createdAllocation = allocation;
    });

    return RoomAllocation.findById(createdAllocation._id)
      .populate({
        path: 'studentId',
        select: 'registrationNumber gender userId',
        populate: { path: 'userId', select: 'fullName email' },
      })
      .populate('hostelId', 'code name')
      .populate('roomId', 'roomNumber roomType capacity occupiedBeds')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'Duplicate active allocation or bed conflict detected.',
        'ALLOCATION_CONFLICT'
      );
    }
    throw err;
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
      select: 'registrationNumber gender userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('hostelId', 'code name')
    .populate('roomId', 'roomNumber roomType capacity occupiedBeds')
    .sort({ createdAt: -1 })
    .lean();
};

export const getMyAllocations = async (studentId) => {
  if (!studentId) return { active: null, history: [] };
  const all = await RoomAllocation.find({ studentId })
    .populate('hostelId', 'code name location wardenName')
    .populate('roomId', 'roomNumber floor roomType capacity occupiedBeds')
    .sort({ createdAt: -1 })
    .lean();

  const active = all.find((a) => a.status === 'ACTIVE') || null;
  return { active, history: all };
};

export const cancelAllocationTransactional = async (allocationId, adminUserId, { endReason }) => {
  ensureObjectId(allocationId, 'allocation');
  const session = await mongoose.startSession();
  try {
    let resultDoc;
    await session.withTransaction(async () => {
      const allocation = await RoomAllocation.findById(allocationId).session(session);
      if (!allocation) throw new ApiError(404, 'Allocation not found.', 'NOT_FOUND');
      if (allocation.status !== 'ACTIVE') {
        throw new ApiError(400, 'Only ACTIVE allocations can be cancelled.', 'INVALID_STATE');
      }

      allocation.status = 'CANCELLED';
      allocation.endedAt = new Date();
      allocation.endReason = endReason || 'Cancelled by administrator';
      await allocation.save({ session });

      const room = await Room.findOneAndUpdate(
        { _id: allocation.roomId, occupiedBeds: { $gt: 0 } },
        { $inc: { occupiedBeds: -1 } },
        { new: true, session }
      );

      if (room && room.status !== 'MAINTENANCE' && room.occupiedBeds < room.capacity) {
        room.status = 'AVAILABLE';
        await room.save({ session });
      }

      const student = await Student.findById(allocation.studentId).session(session);
      if (student?.userId) {
        await Notification.create(
          [
            {
              recipientUserId: student.userId,
              senderUserId: adminUserId,
              module: 'HOSTEL',
              title: 'Room Allocation Cancelled',
              message: `Your room allocation was cancelled. Reason: ${allocation.endReason}`,
              relatedEntityType: 'RoomAllocation',
              relatedEntityId: allocation._id,
            },
          ],
          { session }
        );
      }

      resultDoc = allocation;
    });

    return resultDoc.toObject();
  } finally {
    await session.endSession();
  }
};

export const submitTransferRequest = async (studentId, payload) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');

  const activeAlloc = await RoomAllocation.findOne({ studentId, status: 'ACTIVE' }).lean();
  if (!activeAlloc) {
    throw new ApiError(
      400,
      'You need an active room allocation before submitting a room transfer request.',
      'NO_ACTIVE_ALLOCATION'
    );
  }

  if (payload.requestedHostelId) ensureObjectId(payload.requestedHostelId, 'hostel');
  if (payload.requestedRoomId) ensureObjectId(payload.requestedRoomId, 'room');

  try {
    const reqDoc = await RoomTransferRequest.create({
      studentId,
      currentAllocationId: activeAlloc._id,
      currentRoomId: activeAlloc.roomId,
      requestedHostelId: payload.requestedHostelId || null,
      requestedRoomId: payload.requestedRoomId || null,
      reason: payload.reason,
      status: 'PENDING',
    });

    return RoomTransferRequest.findById(reqDoc._id)
      .populate('currentRoomId', 'roomNumber')
      .populate('requestedRoomId', 'roomNumber')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'You already have a pending room transfer request.',
        'DUPLICATE_PENDING_TRANSFER'
      );
    }
    throw err;
  }
};

export const listMyTransferRequests = async (studentId) => {
  if (!studentId) return [];
  return RoomTransferRequest.find({ studentId })
    .populate('currentRoomId', 'roomNumber')
    .populate('requestedRoomId', 'roomNumber')
    .sort({ createdAt: -1 })
    .lean();
};

export const listAllTransferRequests = async () => {
  return RoomTransferRequest.find()
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('currentRoomId', 'roomNumber capacity occupiedBeds')
    .populate('requestedRoomId', 'roomNumber capacity occupiedBeds')
    .sort({ createdAt: -1 })
    .lean();
};

export const reviewTransferRequestTransactional = async (
  transferId,
  adminUserId,
  { decision, targetRoomId, targetBedNumber, decisionRemarks }
) => {
  ensureObjectId(transferId, 'transfer request');
  const session = await mongoose.startSession();
  try {
    let resultDoc;
    await session.withTransaction(async () => {
      const transfer = await RoomTransferRequest.findById(transferId).session(session);
      if (!transfer) throw new ApiError(404, 'Transfer request not found.', 'NOT_FOUND');
      if (transfer.status !== 'PENDING') {
        throw new ApiError(400, 'Transfer request has already been processed.', 'ALREADY_PROCESSED');
      }

      const student = await Student.findById(transfer.studentId).session(session);

      if (decision === 'REJECTED') {
        transfer.status = 'REJECTED';
        transfer.reviewedBy = adminUserId;
        transfer.reviewedAt = new Date();
        transfer.decisionRemarks = decisionRemarks || '';
        await transfer.save({ session });

        if (student?.userId) {
          await Notification.create(
            [
              {
                recipientUserId: student.userId,
                senderUserId: adminUserId,
                module: 'HOSTEL',
                title: 'Room Transfer Request Rejected',
                message: `Your room transfer request was not approved. ${decisionRemarks ? `Remarks: ${decisionRemarks}` : ''}`,
              },
            ],
            { session }
          );
        }
        resultDoc = transfer;
        return;
      }

      // APPROVED: release current allocation & bed, assign new room & bed atomically
      const destinationRoomId = targetRoomId || transfer.requestedRoomId;
      if (!destinationRoomId || !targetBedNumber) {
        throw new ApiError(
          400,
          'Target room and bed number are required to approve a room transfer.',
          'MISSING_TARGET_ROOM_BED'
        );
      }
      ensureObjectId(destinationRoomId, 'target room');

      const oldAlloc = await RoomAllocation.findById(transfer.currentAllocationId).session(session);
      if (!oldAlloc || oldAlloc.status !== 'ACTIVE') {
        throw new ApiError(400, 'Current active room allocation not found.', 'NO_ACTIVE_ALLOCATION');
      }

      const destRoom = await Room.findOneAndUpdate(
        {
          _id: destinationRoomId,
          status: { $ne: 'MAINTENANCE' },
          $expr: { $lt: ['$occupiedBeds', '$capacity'] },
        },
        { $inc: { occupiedBeds: 1 } },
        { new: true, session }
      );
      if (!destRoom) {
        throw new ApiError(409, 'Target room is full or unavailable.', 'TARGET_ROOM_FULL');
      }
      if (targetBedNumber > destRoom.capacity) {
        throw new ApiError(400, 'Target bed number exceeds destination room capacity.', 'INVALID_BED');
      }
      if (destRoom.occupiedBeds >= destRoom.capacity) {
        destRoom.status = 'FULL';
        await destRoom.save({ session });
      }

      oldAlloc.status = 'TRANSFERRED';
      oldAlloc.endedAt = new Date();
      oldAlloc.endReason = 'Transferred to another room';
      await oldAlloc.save({ session });

      const oldRoom = await Room.findOneAndUpdate(
        { _id: oldAlloc.roomId, occupiedBeds: { $gt: 0 } },
        { $inc: { occupiedBeds: -1 } },
        { new: true, session }
      );
      if (oldRoom && oldRoom.status !== 'MAINTENANCE' && oldRoom.occupiedBeds < oldRoom.capacity) {
        oldRoom.status = 'AVAILABLE';
        await oldRoom.save({ session });
      }

      const [newAlloc] = await RoomAllocation.create(
        [
          {
            studentId: oldAlloc.studentId,
            hostelId: destRoom.hostelId,
            roomId: destRoom._id,
            bedNumber: targetBedNumber,
            applicationId: oldAlloc.applicationId,
            semesterId: oldAlloc.semesterId,
            status: 'ACTIVE',
            allocatedBy: adminUserId,
            allocatedAt: new Date(),
          },
        ],
        { session }
      );

      transfer.status = 'APPROVED';
      transfer.reviewedBy = adminUserId;
      transfer.reviewedAt = new Date();
      transfer.decisionRemarks = decisionRemarks || '';
      await transfer.save({ session });

      if (student?.userId) {
        await Notification.create(
          [
            {
              recipientUserId: student.userId,
              senderUserId: adminUserId,
              module: 'HOSTEL',
              title: 'Room Transfer Approved',
              message: `You have been transferred to Room ${destRoom.roomNumber}, Bed #${targetBedNumber}.`,
              relatedEntityType: 'RoomAllocation',
              relatedEntityId: newAlloc._id,
            },
          ],
          { session }
        );
      }

      resultDoc = transfer;
    });

    return resultDoc.toObject();
  } finally {
    await session.endSession();
  }
};