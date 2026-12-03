import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import '../models/Department.js';
import '../models/Program.js';
import '../models/Semester.js';
import { ApiError } from '../utils/ApiError.js';
import { signAuthToken } from '../utils/tokenUtils.js';
import { ROLES } from '../constants/roles.js';

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account is inactive. Contact administration.', 'ACCOUNT_INACTIVE');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  let studentProfile = null;
  if (user.role === ROLES.STUDENT) {
    studentProfile = await Student.findOne({ userId: user._id })
      .populate('departmentId', 'code name')
      .populate('programId', 'code name degreeLevel')
      .populate('currentSemesterId', 'name code isCurrent')
      .lean();
  }

  const token = signAuthToken({
    userId: user._id.toString(),
    role: user.role,
  });

  return {
    token,
    user: {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      lastLoginAt: user.lastLoginAt,
      studentProfile,
    },
  };
};

export const getCurrentUserProfile = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  let studentProfile = null;
  if (user.role === ROLES.STUDENT) {
    studentProfile = await Student.findOne({ userId: user._id })
      .populate('departmentId', 'code name')
      .populate('programId', 'code name degreeLevel')
      .populate('currentSemesterId', 'name code isCurrent')
      .lean();
  }

  return {
    id: user._id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    studentProfile,
  };
};

export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  const saltRounds = 12;
  user.passwordHash = await bcrypt.hash(newPassword, saltRounds);
  await user.save();
};