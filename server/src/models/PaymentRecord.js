import mongoose from 'mongoose';
import { PAYMENT_METHODS, PAYMENT_VERIFICATION_STATUS } from '../constants/enums.js';

const paymentRecordSchema = new mongoose.Schema(
  {
    feeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fee',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    referenceNumber: {
      type: String,
      required: [true, 'Payment challan or reference number is required'],
      trim: true,
      maxlength: 80,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    verificationStatus: {
      type: String,
      enum: PAYMENT_VERIFICATION_STATUS,
      default: 'PENDING_VERIFICATION',
      required: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  { timestamps: true }
);

paymentRecordSchema.index(
  { referenceNumber: 1 },
  { unique: true, sparse: true }
);
paymentRecordSchema.index({ feeId: 1, verificationStatus: 1 });
paymentRecordSchema.index({ studentId: 1, createdAt: -1 });

export const PaymentRecord = mongoose.model('PaymentRecord', paymentRecordSchema);