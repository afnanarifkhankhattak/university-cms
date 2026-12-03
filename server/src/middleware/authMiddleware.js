import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/tokenUtils.js';
import { ROLES } from '../constants/roles.js';

export const protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.', 'UNAUTHENTICATED');
  }

  let decoded;
  try {
    decoded = verifyAuthToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired session token. Please log in again.', 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.userId).lean();
  if (!user) {
    throw new ApiError(401, 'User account not found.', 'USER_NOT_FOUND');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact administration.', 'ACCOUNT_INACTIVE');
  }

  let studentProfile = null;
  if (user.role === ROLES.STUDENT) {
    studentProfile = await Student.findOne({ userId: user._id }).lean();
  }

  req.user = {
    _id: user._id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    studentId: studentProfile?._id || null,
    studentProfile,
  };

  next();
});