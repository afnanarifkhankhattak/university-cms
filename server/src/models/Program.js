import mongoose from 'mongoose';
import { DEGREE_LEVELS } from '../constants/enums.js';

const programSchema = new mongoose.Schema(
  {
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department reference is required'],
    },
    code: {
      type: String,
      required: [true, 'Program code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 20,
    },
    name: {
      type: String,
      required: [true, 'Program name is required'],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    degreeLevel: {
      type: String,
      enum: DEGREE_LEVELS,
      default: 'BS',
      required: true,
    },
    totalSemesters: {
      type: Number,
      required: true,
      min: 1,
      max: 16,
      default: 8,
    },
    totalCreditHours: {
      type: Number,
      required: true,
      min: 1,
      max: 300,
      default: 130,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

programSchema.index({ departmentId: 1, isActive: 1 });

export const Program = mongoose.model('Program', programSchema);