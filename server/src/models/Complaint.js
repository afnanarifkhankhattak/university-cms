import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITY,
  COMPLAINT_STATUS,
} from '../constants/enums.js';

const complaintSchema = new mongoose.Schema(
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
      default: null,
    },
    subject: {
      type: String,
      required: [true, 'Complaint subject is required'],
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: 5,
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITY,
      default: 'MEDIUM',
      required: true,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUS,
      default: 'OPEN',
      required: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, priority: 1, createdAt: -1 });
complaintSchema.index({ studentId: 1, createdAt: -1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);