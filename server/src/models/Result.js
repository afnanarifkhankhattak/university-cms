import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
    },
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
    obtainedMarks: {
      type: Number,
      required: true,
      min: 0,
    },
    grade: {
      type: String,
      trim: true,
      maxlength: 5,
      default: 'PENDING',
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

resultSchema.index({ examId: 1, studentId: 1 }, { unique: true });
resultSchema.index({ studentId: 1, isPublished: 1 });

export const Result = mongoose.model('Result', resultSchema);