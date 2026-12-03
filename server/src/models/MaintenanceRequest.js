import mongoose from 'mongoose';
import { COMPLAINT_PRIORITY, MAINTENANCE_STATUS } from '../constants/enums.js';

const maintenanceRequestSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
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
    title: {
      type: String,
      required: [true, 'Maintenance title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    assignedToName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITY,
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: MAINTENANCE_STATUS,
      default: 'PENDING',
      required: true,
    },
    scheduledDate: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    workNotes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
  },
  { timestamps: true }
);

maintenanceRequestSchema.index({ hostelId: 1, status: 1 });
maintenanceRequestSchema.index({ complaintId: 1 });

export const MaintenanceRequest = mongoose.model(
  'MaintenanceRequest',
  maintenanceRequestSchema
);