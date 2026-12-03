import crypto from 'crypto';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import * as authServiceModule from '../services/authService.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  getAuthCookieOptions,
  getCsrfCookieOptions,
} from '../utils/tokenUtils.js';

const { loginUser, getCurrentUserProfile } = authServiceModule;
const changePasswordHandler =
  authServiceModule.changeUserPassword ||
  authServiceModule.changePassword ||
  authServiceModule.updatePassword;

export const login = asyncHandler(async (req, res) => {
  const { token, user } = await loginUser(req.body);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  const csrfToken =
    req.cookies?.[CSRF_COOKIE_NAME] || crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  res.status(200).json(
    new ApiResponse('Login successful.', {
      user,
      token,
      accessToken: token,
      csrfToken,
    })
  );
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    ...getAuthCookieOptions(),
    maxAge: undefined,
  });
  res.clearCookie(CSRF_COOKIE_NAME, {
    ...getCsrfCookieOptions(),
    maxAge: undefined,
  });
  res.status(200).json(new ApiResponse('Logged out successfully.'));
});

export const getMe = asyncHandler(async (req, res) => {
  const profile = await getCurrentUserProfile(req.user._id);
  const csrfToken =
    req.cookies?.[CSRF_COOKIE_NAME] || crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  res.status(200).json(
    new ApiResponse('Current user fetched.', {
      user: profile,
      csrfToken,
    })
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  if (!changePasswordHandler) {
    return res
      .status(501)
      .json(new ApiResponse('Password change service not configured.'));
  }
  await changePasswordHandler(req.user._id, req.body);
  res.status(200).json(new ApiResponse('Password updated successfully.'));
});