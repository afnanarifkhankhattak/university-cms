import mongoose from 'mongoose';
import { Fee } from '../models/Fee.js';
import { PaymentRecord } from '../models/PaymentRecord.js';
import { Student } from '../models/Student.js';
import { Notification } from '../models/Notification.js';
import { env } from '../config/env.js';
import { resolveActiveSemesterId } from './hostelService.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

const computeFeeStatus = (totalAmount, paidAmount, dueDate) => {
  if (paidAmount >= totalAmount && totalAmount > 0) return 'PAID';
  if (paidAmount > 0 && paidAmount < totalAmount) return 'PARTIALLY_PAID';
  if (dueDate && new Date(dueDate) < new Date()) return 'OVERDUE';
  return 'UNPAID';
};

export const listFeesAdmin = async () => {
  return Fee.find()
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('semesterId', 'name code')
    .sort({ createdAt: -1 })
    .lean();
};

export const listMyFees = async (studentId) => {
  if (!studentId) return [];
  return Fee.find({ studentId })
    .populate('semesterId', 'name code')
    .sort({ createdAt: -1 })
    .lean();
};

export const createFeeVoucher = async (adminUserId, payload) => {
  ensureObjectId(payload.studentId, 'student');
  const student = await Student.findById(payload.studentId).lean();
  if (!student) throw new ApiError(404, 'Student not found.', 'STUDENT_NOT_FOUND');

  const semesterId = await resolveActiveSemesterId(payload.semesterId);
  const totalAmount = Number(payload.totalAmount);

  try {
    const created = await Fee.create({
      studentId: student._id,
      semesterId,
      voucherNumber: payload.voucherNumber.toUpperCase().trim(),
      category: payload.category,
      currency: env.currency || 'PKR',
      totalAmount,
      paidAmount: 0,
      balanceAmount: totalAmount,
      dueDate: payload.dueDate,
      status: computeFeeStatus(totalAmount, 0, payload.dueDate),
      lineItems: payload.lineItems || [],
      createdBy: adminUserId,
    });

    if (student.userId) {
      await Notification.create({
        recipientUserId: student.userId,
        senderUserId: adminUserId,
        module: 'FEE',
        title: `New Fee Voucher: ${created.voucherNumber}`,
        message: `A ${created.category} voucher of ${created.currency} ${totalAmount.toLocaleString()} has been issued.`,
      });
    }

    return Fee.findById(created._id)
      .populate({
        path: 'studentId',
        select: 'registrationNumber userId',
        populate: { path: 'userId', select: 'fullName' },
      })
      .populate('semesterId', 'name code')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Voucher number already exists.', 'DUPLICATE_VOUCHER');
    }
    throw err;
  }
};

export const submitPaymentRecord = async (studentId, payload) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
  ensureObjectId(payload.feeId, 'fee voucher');

  const fee = await Fee.findById(payload.feeId).lean();
  if (!fee) throw new ApiError(404, 'Fee voucher not found.', 'FEE_NOT_FOUND');

  if (fee.studentId.toString() !== studentId.toString()) {
    throw new ApiError(
      403,
      'You can only submit payment records for your own fee vouchers.',
      'FORBIDDEN_OWNERSHIP'
    );
  }

  try {
    const payment = await PaymentRecord.create({
      feeId: fee._id,
      studentId,
      amount: Number(payload.amount),
      paymentMethod: payload.paymentMethod,
      referenceNumber: payload.referenceNumber.trim(),
      paymentDate: new Date(),
      verificationStatus: 'PENDING_VERIFICATION',
      notes: payload.notes || '',
    });

    return PaymentRecord.findById(payment._id).populate('feeId', 'voucherNumber category').lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'This payment challan / reference number has already been submitted.',
        'DUPLICATE_PAYMENT_REF'
      );
    }
    throw err;
  }
};

export const listMyPayments = async (studentId) => {
  if (!studentId) return [];
  return PaymentRecord.find({ studentId })
    .populate('feeId', 'voucherNumber category currency')
    .sort({ createdAt: -1 })
    .lean();
};

export const listPaymentsAdmin = async () => {
  return PaymentRecord.find()
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName' },
    })
    .populate('feeId', 'voucherNumber category totalAmount paidAmount balanceAmount currency')
    .sort({ createdAt: -1 })
    .lean();
};

export const verifyPaymentTransactional = async (paymentId, adminUserId, { decision, notes }) => {
  ensureObjectId(paymentId, 'payment record');
  const session = await mongoose.startSession();

  try {
    let resultPayment;
    await session.withTransaction(async () => {
      const payment = await PaymentRecord.findById(paymentId).session(session);
      if (!payment) throw new ApiError(404, 'Payment record not found.', 'NOT_FOUND');
      if (payment.verificationStatus !== 'PENDING_VERIFICATION') {
        throw new ApiError(
          400,
          'Payment record has already been verified or rejected.',
          'ALREADY_PROCESSED'
        );
      }

      const fee = await Fee.findById(payment.feeId).session(session);
      if (!fee) throw new ApiError(404, 'Associated fee voucher not found.', 'FEE_NOT_FOUND');

      const student = await Student.findById(payment.studentId).session(session);

      payment.verificationStatus = decision;
      payment.verifiedBy = adminUserId;
      payment.verifiedAt = new Date();
      if (notes) payment.notes = notes;
      await payment.save({ session });

      if (decision === 'VERIFIED') {
        const nextPaid = Math.min(fee.totalAmount, Number(fee.paidAmount || 0) + Number(payment.amount));
        const nextBalance = Math.max(0, Number(fee.totalAmount) - nextPaid);
        fee.paidAmount = nextPaid;
        fee.balanceAmount = nextBalance;
        fee.status = computeFeeStatus(fee.totalAmount, nextPaid, fee.dueDate);
        await fee.save({ session });
      }

      if (student?.userId) {
        await Notification.create(
          [
            {
              recipientUserId: student.userId,
              senderUserId: adminUserId,
              module: 'FEE',
              title: `Payment ${decision}: ${fee.voucherNumber}`,
              message:
                decision === 'VERIFIED'
                  ? `Your payment of ${fee.currency} ${Number(payment.amount).toLocaleString()} (Ref: ${payment.referenceNumber}) has been verified.`
                  : `Your payment submission (Ref: ${payment.referenceNumber}) was rejected. ${notes ? `Notes: ${notes}` : ''}`,
            },
          ],
          { session }
        );
      }

      resultPayment = payment;
    });

    return resultPayment.toObject();
  } finally {
    await session.endSession();
  }
};