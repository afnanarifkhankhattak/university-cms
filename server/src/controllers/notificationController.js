import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  createNotificationDispatch,
  listMyNotifications,
  markNotificationRead,
} from '../services/notificationService.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const data = await listMyNotifications(req.user._id);
  res.status(200).json(new ApiResponse('Notifications fetched.', data));
});

export const patchNotificationRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse('Notification marked as read.', { notification }));
});

export const postNotification = asyncHandler(async (req, res) => {
  const result = await createNotificationDispatch(req.user._id, req.body);
  res.status(201).json(new ApiResponse('Notification sent.', result));
});