import mongoose from 'mongoose';
import { ROOM_STATUS, ROOM_TYPES } from '../constants/enums.js';

const roomSchema = new mongoose.Schema(
  {
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      uppercase: true,
      trim: true,
      maxlength: 25,
    },
    floor: {
      type: Number,
      required: true,
      min: 0,
      max: 50,
      default: 1,
    },
    roomType: {
      type: String,
      enum: ROOM_TYPES,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    occupiedBeds: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator(value) {
          return value <= this.capacity;
        },
        message: 'Occupied beds cannot exceed room capacity',
      },
    },
    status: {
      type: String,
      enum: ROOM_STATUS,
      default: 'AVAILABLE',
      required: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

roomSchema.index({ hostelId: 1, roomNumber: 1 }, { unique: true });
roomSchema.index({ hostelId: 1, status: 1, roomType: 1 });

export const Room = mongoose.model('Room', roomSchema);