import mongoose from 'mongoose';
import { ACADEMIC_STATUS, GENDER_TYPES } from '../constants/enums.js';

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100, default: '' },
    relation: { type: String, trim: true, maxlength: 50, default: '' },
    phone: { type: String, trim: true, maxlength: 25, default: '' },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User account reference is required'],
      unique: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
      required: [true, 'Program is required'],
    },
    currentSemesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: '',
    },
    gender: {
      type: String,
      enum: GENDER_TYPES,
      required: [true, 'Gender is required'],
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    emergencyContact: {
      type: emergencyContactSchema,
      default: () => ({}),
    },
    academicStatus: {
      type: String,
      enum: ACADEMIC_STATUS,
      default: 'ACTIVE',
      required: true,
    },
  },
  { timestamps: true }
);

studentSchema.index({ departmentId: 1, programId: 1, academicStatus: 1 });

export const Student = mongoose.model('Student', studentSchema);