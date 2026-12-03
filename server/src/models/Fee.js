import mongoose from 'mongoose';
import { FEE_CATEGORIES, FEE_STATUS } from '../constants/enums.js';

const lineItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const feeSchema = new mongoose.Schema(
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
    voucherNumber: {
      type: String,
      required: [true, 'Voucher number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: FEE_CATEGORIES,
      required: true,
    },
    currency: {
      type: String,
      default: 'PKR',
      uppercase: true,
      trim: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paidAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    balanceAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: FEE_STATUS,
      default: 'UNPAID',
    },
    lineItems: {
      type: [lineItemSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

feeSchema.index({ studentId: 1, semesterId: 1, status: 1 });

export const Fee = mongoose.model('Fee', feeSchema);