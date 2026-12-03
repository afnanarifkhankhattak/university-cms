import { Router } from 'express';
import {
  getMyNotifications,
  patchNotificationRead,
  postNotification,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { ROLES } from '../constants/roles.js';
import { createNotificationSchema } from '../validators/notificationValidator.js';

const router = Router();

router.use(protect);

router.get('/', getMyNotifications);
router.patch('/:id/read', patchNotificationRead);
router.post(
  '/',
  authorize(ROLES.HOSTEL_ADMIN, ROLES.ACADEMIC_ADMIN),
  validateBody(createNotificationSchema),
  postNotification
);

export default router;