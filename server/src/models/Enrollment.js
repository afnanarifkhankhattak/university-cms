import mongoose from 'mongoose';
import { ENROLLMENT_STATUS } from '../constants/enums.js';

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    courseSectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseSection',
      required: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    status: {
      type: String,
      enum: ENROLLMENT_STATUS,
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
    remarks: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

// Blocks duplicate active/pending enrollments for the same student & section while keeping dropped history
enrollmentSchema.index(
  { studentId: 1, courseSectionId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['PENDING', 'ENROLLED'] } },
  }
);
enrollmentSchema.index({ semesterId: 1, status: 1 });

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);