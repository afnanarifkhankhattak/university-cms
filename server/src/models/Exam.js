import mongoose from 'mongoose';
import { EXAM_TYPES } from '../constants/enums.js';

const examSchema = new mongoose.Schema(
  {
    courseSectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseSection',
      required: true,
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    examType: {
      type: String,
      enum: EXAM_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Exam title is required'],
      trim: true,
      maxlength: 140,
    },
    examDate: {
      type: Date,
      required: [true, 'Exam date is required'],
    },
    venue: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Main Examination Hall',
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1,
      max: 500,
    },
    weightagePercent: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

examSchema.index({ courseSectionId: 1, examType: 1 });
examSchema.index({ semesterId: 1, examDate: 1 });

export const Exam = mongoose.model('Exam', examSchema);