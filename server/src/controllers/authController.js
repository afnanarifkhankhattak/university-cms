import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  changeUserPassword,
  getCurrentUserProfile,
  loginUser,
} from '../services/authService.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  getAuthCookieOptions,
  getCsrfCookieOptions,
} from '../utils/tokenUtils.js';

export const login = asyncHandler(async (req, res) => {
  const { token, user } = await loginUser(req.body);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  // Also ensure a CSRF cookie exists so subsequent mutating calls have one ready
  if (!req.cookies?.[CSRF_COOKIE_NAME]) {
    const crypto = await import('crypto');
    res.cookie(
      CSRF_COOKIE_NAME,
      crypto.randomBytes(32).toString('hex'),
      getCsrfCookieOptions()
    );
  }

  res.status(200).json(new ApiResponse('Login successful.', { user }));
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    ...getAuthCookieOptions(),
    maxAge: undefined,
  });
  res.status(200).json(new ApiResponse('Logged out successfully.'));
});

export const getMe = asyncHandler(async (req, res) => {
  const profile = await getCurrentUserProfile(req.user._id);
  res.status(200).json(new ApiResponse('Current user fetched.', { user: profile }));
});

export const changePassword = asyncHandler(async (req, res) => {
  await changeUserPassword(req.user._id, req.body);
  res.status(200).json(new ApiResponse('Password updated successfully.'));
});