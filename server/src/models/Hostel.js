import mongoose from 'mongoose';
import { HOSTEL_GENDER_TYPES, HOSTEL_STATUS } from '../constants/enums.js';

const hostelSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Hostel code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 20,
    },
    name: {
      type: String,
      required: [true, 'Hostel name is required'],
      unique: true,
      trim: true,
      maxlength: 120,
    },
    genderType: {
      type: String,
      enum: HOSTEL_GENDER_TYPES,
      required: true,
    },
    location: {
      type: String,
      required: [true, 'Hostel location is required'],
      trim: true,
      maxlength: 200,
    },
    wardenName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    contactNumber: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    status: {
      type: String,
      enum: HOSTEL_STATUS,
      default: 'ACTIVE',
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

hostelSchema.index({ status: 1, genderType: 1 });

export const Hostel = mongoose.model('Hostel', hostelSchema);