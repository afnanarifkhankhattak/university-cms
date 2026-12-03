import mongoose from 'mongoose';

const courseSectionSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course reference is required'],
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: [true, 'Semester reference is required'],
    },
    sectionCode: {
      type: String,
      required: [true, 'Section code is required'],
      uppercase: true,
      trim: true,
      maxlength: 15,
    },
    instructorName: {
      type: String,
      required: [true, 'Instructor name is required'],
      trim: true,
      maxlength: 120,
    },
    schedule: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'TBD',
    },
    roomLocation: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'TBD',
    },
    maxCapacity: {
      type: Number,
      required: true,
      min: 1,
      max: 500,
      default: 40,
    },
    enrolledCount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

courseSectionSchema.index(
  { courseId: 1, semesterId: 1, sectionCode: 1 },
  { unique: true }
);
courseSectionSchema.index({ semesterId: 1, isOpen: 1 });

export const CourseSection = mongoose.model('CourseSection', courseSectionSchema);