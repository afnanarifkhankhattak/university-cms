import { Router } from 'express';
import {
  changePassword,
  getMe,
  login,
  logout,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { issueCsrfToken } from '../middleware/csrfMiddleware.js';
import { changePasswordSchema, loginSchema } from '../validators/authValidator.js';

const router = Router();

router.get('/csrf-token', issueCsrfToken);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.patch(
  '/change-password',
  protect,
  validateBody(changePasswordSchema),
  changePassword
);

export default router;