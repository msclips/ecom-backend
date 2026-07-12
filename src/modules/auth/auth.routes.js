'use strict';

// Routing only — delegate to the controller. Rate limiting is applied to the
// sensitive endpoints (signup / login / password reset).

const express = require('express');

const controller = require('./auth.controller');
const rateLimit = require('../../middlewares/rateLimit');
const config = require('../../config');

const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
});

const router = express.Router();

router.post('/auth/signup', authLimiter, controller.signup);
router.post('/auth/verify-email', controller.verifyEmail);
router.post('/auth/login', authLimiter, controller.login);
router.post('/auth/request-password-reset', authLimiter, controller.requestPasswordReset);
router.post('/auth/reset-password', authLimiter, controller.resetPassword);

module.exports = router;
