import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const listMyNotifications = async (userId) => {
  const items = await Notification.find({ recipientUserId: userId })
    .populate('senderUserId', 'fullName role')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const unreadCount = items.filter((item) => !item.isRead).length;
  return { items, unreadCount };
};

export const markNotificationRead = async (notificationId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new ApiError(400, 'Invalid notification ID.', 'INVALID_ID');
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientUserId: userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  ).lean();

  if (!notification) {
    throw new ApiError(404, 'Notification not found or does not belong to you.', 'NOT_FOUND');
  }

  return notification;
};

export const createNotificationDispatch = async (senderUserId, payload) => {
  const { recipientUserId, targetRole, module, title, message } = payload;

  if (recipientUserId) {
    if (!mongoose.Types.ObjectId.isValid(recipientUserId)) {
      throw new ApiError(400, 'Invalid recipient user ID.', 'INVALID_ID');
    }
    const recipient = await User.findById(recipientUserId).lean();
    if (!recipient) {
      throw new ApiError(404, 'Recipient user not found.', 'RECIPIENT_NOT_FOUND');
    }
    const created = await Notification.create({
      recipientUserId: recipient._id,
      senderUserId,
      module,
      title,
      message,
    });
    return { deliveredCount: 1, notifications: [created] };
  }

  const filter = { isActive: true };
  if (targetRole) {
    filter.role = targetRole;
  }

  const recipients = await User.find(filter).select('_id').lean();
  if (!recipients.length) {
    return { deliveredCount: 0, notifications: [] };
  }

  const docs = recipients.map((u) => ({
    recipientUserId: u._id,
    senderUserId,
    module,
    title,
    message,
  }));

  const inserted = await Notification.insertMany(docs);
  return { deliveredCount: inserted.length, notifications: inserted };
};