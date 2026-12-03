import mongoose from 'mongoose';
import { HOSTEL_APPLICATION_STATUS, ROOM_TYPES } from '../constants/enums.js';

const hostelApplicationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    preferredHostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      default: null,
    },
    preferredRoomType: {
      type: String,
      enum: ROOM_TYPES,
      default: 'DOUBLE',
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Application reason is required'],
      trim: true,
      minlength: 5,
      maxlength: 600,
    },
    status: {
      type: String,
      enum: HOSTEL_APPLICATION_STATUS,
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

// Only one active/pending/approved/allocated hostel application per student per semester
hostelApplicationSchema.index(
  { studentId: 1, semesterId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['PENDING', 'APPROVED', 'ALLOCATED'] },
    },
  }
);
hostelApplicationSchema.index({ status: 1, createdAt: -1 });

export const HostelApplication = mongoose.model(
  'HostelApplication',
  hostelApplicationSchema
);