import mongoose from 'mongoose';

const semesterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Semester name is required'],
      trim: true,
      maxlength: 80,
    },
    code: {
      type: String,
      required: [true, 'Semester code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 20,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator(value) {
          return !this.startDate || value > this.startDate;
        },
        message: 'End date must be after start date',
      },
    },
    enrollmentOpen: {
      type: Boolean,
      default: false,
    },
    isCurrent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Only one semester may be marked as the active current semester at a time
semesterSchema.index(
  { isCurrent: 1 },
  { unique: true, partialFilterExpression: { isCurrent: true } }
);

export const Semester = mongoose.model('Semester', semesterSchema);