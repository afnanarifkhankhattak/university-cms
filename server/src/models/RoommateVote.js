import mongoose from 'mongoose';
import { VOTE_STATUSES } from '../constants/enums.js';

const roommateVoteSchema = new mongoose.Schema(
  {
    voterStudentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    candidateStudentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      validate: {
        validator(value) {
          return !this.voterStudentId || value.toString() !== this.voterStudentId.toString();
        },
        message: 'A student cannot vote for themselves as a roommate',
      },
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    compatibilityScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    status: {
      type: String,
      enum: VOTE_STATUSES,
      default: 'ACTIVE',
      required: true,
    },
  },
  { timestamps: true }
);

roommateVoteSchema.index(
  { voterStudentId: 1, candidateStudentId: 1, semesterId: 1 },
  { unique: true }
);
roommateVoteSchema.index({ candidateStudentId: 1, semesterId: 1, status: 1 });

export const RoommateVote = mongoose.model('RoommateVote', roommateVoteSchema);