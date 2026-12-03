import mongoose from 'mongoose';
import {
  CLEANLINESS_LEVELS,
  GUEST_PREFERENCES,
  NOISE_TOLERANCES,
  SLEEP_SCHEDULES,
  SMOKING_STATUSES,
  STUDY_HABITS,
} from '../constants/enums.js';

const roommatePreferenceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    sleepSchedule: {
      type: String,
      enum: SLEEP_SCHEDULES,
      default: 'MODERATE',
      required: true,
    },
    studyHabit: {
      type: String,
      enum: STUDY_HABITS,
      default: 'FLEXIBLE',
      required: true,
    },
    cleanlinessLevel: {
      type: String,
      enum: CLEANLINESS_LEVELS,
      default: 'MODERATE',
      required: true,
    },
    noiseTolerance: {
      type: String,
      enum: NOISE_TOLERANCES,
      default: 'MEDIUM',
      required: true,
    },
    guestPreference: {
      type: String,
      enum: GUEST_PREFERENCES,
      default: 'OCCASIONAL',
      required: true,
    },
    smokingStatus: {
      type: String,
      enum: SMOKING_STATUSES,
      default: 'NON_SMOKER',
      required: true,
    },
    isSeekingRoommate: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

roommatePreferenceSchema.index({ studentId: 1, semesterId: 1 }, { unique: true });
roommatePreferenceSchema.index({ semesterId: 1, isSeekingRoommate: 1 });

export const RoommatePreference = mongoose.model(
  'RoommatePreference',
  roommatePreferenceSchema
);