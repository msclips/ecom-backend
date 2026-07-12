'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./auth.service');
const validation = require('./auth.validation');

// POST /api/v1/auth/signup
const signup = asyncHandler(async (req, res) => {
  const data = validation.validateSignup(req.body);
  const user = await service.signup(data);
  res.status(201).json({ user });
});

// POST /api/v1/auth/verify-email
const verifyEmail = asyncHandler(async (req, res) => {
  const data = validation.validateVerifyEmail(req.body);
  const user = await service.verifyEmail(data);
  res.json({ user });
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const data = validation.validateLogin(req.body);
  const result = await service.login(data); // { token, user }
  res.json(result);
});

// POST /api/v1/auth/request-password-reset
const requestPasswordReset = asyncHandler(async (req, res) => {
  const data = validation.validateRequestReset(req.body);
  const result = await service.requestPasswordReset(data);
  res.json(result);
});

// POST /api/v1/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const data = validation.validateResetPassword(req.body);
  const result = await service.resetPassword(data);
  res.json(result);
});

module.exports = {
  signup,
  verifyEmail,
  login,
  requestPasswordReset,
  resetPassword,
};
