import mongoose from 'mongoose';
import { TRANSFER_REQUEST_STATUS } from '../constants/enums.js';

const roomTransferRequestSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    currentAllocationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomAllocation',
      required: true,
    },
    currentRoomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    requestedHostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      default: null,
    },
    requestedRoomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    reason: {
      type: String,
      required: [true, 'Transfer reason is required'],
      trim: true,
      minlength: 5,
      maxlength: 600,
    },
    status: {
      type: String,
      enum: TRANSFER_REQUEST_STATUS,
      default: 'PENDING',
      required: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    decisionRemarks: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  { timestamps: true }
);

// Only one PENDING transfer request per student at a time
roomTransferRequestSchema.index(
  { studentId: 1 },
  { unique: true, partialFilterExpression: { status: 'PENDING' } }
);
roomTransferRequestSchema.index({ status: 1, createdAt: -1 });

export const RoomTransferRequest = mongoose.model(
  'RoomTransferRequest',
  roomTransferRequestSchema
);