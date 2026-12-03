import mongoose from 'mongoose';
import { ALLOCATION_STATUS } from '../constants/enums.js';

const roomAllocationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    bedNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HostelApplication',
      default: null,
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    status: {
      type: String,
      enum: ALLOCATION_STATUS,
      default: 'ACTIVE',
      required: true,
    },
    allocatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    allocatedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    endReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

// A student cannot hold more than one ACTIVE room allocation at a time
roomAllocationSchema.index(
  { studentId: 1 },
  { unique: true, partialFilterExpression: { status: 'ACTIVE' } }
);

// A specific bed inside a room cannot be assigned to two ACTIVE students simultaneously
roomAllocationSchema.index(
  { roomId: 1, bedNumber: 1 },
  { unique: true, partialFilterExpression: { status: 'ACTIVE' } }
);

roomAllocationSchema.index({ hostelId: 1, status: 1 });
roomAllocationSchema.index({ studentId: 1, createdAt: -1 });

export const RoomAllocation = mongoose.model('RoomAllocation', roomAllocationSchema);