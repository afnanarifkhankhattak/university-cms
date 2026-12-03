import { z } from 'zod';
import { NOTIFICATION_MODULES } from '../constants/enums.js';
import { ALL_ROLES } from '../constants/roles.js';

export const createNotificationSchema = z.object({
  recipientUserId: z.string().trim().optional(),
  targetRole: z.enum(ALL_ROLES).optional(),
  module: z.enum(NOTIFICATION_MODULES).optional().default('SYSTEM'),
  title: z.string().trim().min(2, 'Title is required').max(140),
  message: z.string().trim().min(3, 'Message is required').max(600),
});