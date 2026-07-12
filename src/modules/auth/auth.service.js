'use strict';

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const config = require('../../config');
const ApiError = require('../../common/ApiError');
const { sendMail } = require('../../utils/mailer');
const repository = require('./auth.repository');

// 6-digit numeric code for email verification / password reset.
function generateCode() {
  return String(crypto.randomInt(100000, 1000000));
}

// Shape a user for API responses. Never includes password_hash — and defensively
// strips it in case a full row is ever passed in.
function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    is_verified: user.is_verified,
  };
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

async function signup({ name, email, password, phone }) {
  const existing = await repository.findUserByEmail(email);
  if (existing) {
    throw ApiError.badRequest('Email is already registered', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, config.auth.bcryptRounds);
  const user = await repository.createUser({ name, email, passwordHash, phone });

  const code = generateCode();
  const expiresAt = new Date(
    Date.now() + config.auth.emailVerificationTtlMinutes * 60 * 1000
  );
  await repository.createEmailVerification({ userId: user.id, code, expiresAt });

  await sendMail({
    to: email,
    subject: 'Verify your FreshCart email',
    text:
      `Welcome to FreshCart!\n` +
      `Your verification code is: ${code}\n` +
      `It expires in ${config.auth.emailVerificationTtlMinutes} minutes.`,
  });

  return publicUser(user);
}

async function verifyEmail({ email, code }) {
  const user = await repository.findUserByEmail(email);
  if (!user) {
    throw ApiError.badRequest('Invalid or expired verification code', 'VERIFICATION_INVALID');
  }
  if (user.is_verified) {
    return publicUser(user);
  }

  const record = await repository.findValidEmailVerification({
    userId: user.id,
    code,
  });
  if (!record) {
    throw ApiError.badRequest('Invalid or expired verification code', 'VERIFICATION_INVALID');
  }

  await repository.setVerified(user.id);
  await repository.deleteEmailVerifications(user.id); // consume the code

  return publicUser({ ...user, is_verified: true });
}

async function login({ email, password }) {
  const user = await repository.findUserByEmail(email);
  // Same generic error whether the email is unknown or the password is wrong.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw ApiError.badRequest('Invalid email or password', 'LOGIN_INVALID');
  }
  if (!user.is_verified) {
    throw new ApiError(
      403,
      'EMAIL_NOT_VERIFIED',
      'Please verify your email address before logging in'
    );
  }

  return { token: signToken(user), user: publicUser(user) };
}

async function requestPasswordReset({ email }) {
  const user = await repository.findUserByEmail(email);

  // Only act if the user exists, but always return the same response so the
  // endpoint can't be used to enumerate registered emails.
  if (user) {
    const code = generateCode();
    const expiresAt = new Date(
      Date.now() + config.auth.passwordResetTtlMinutes * 60 * 1000
    );
    await repository.deletePasswordResets(user.id); // invalidate older codes
    await repository.createPasswordReset({ userId: user.id, code, expiresAt });

    await sendMail({
      to: email,
      subject: 'Reset your FreshCart password',
      text:
        `Your password reset code is: ${code}\n` +
        `It expires in ${config.auth.passwordResetTtlMinutes} minutes.`,
    });
  }

  return { message: 'If that email is registered, a reset code has been sent.' };
}

async function resetPassword({ email, code, newPassword }) {
  const user = await repository.findUserByEmail(email);
  if (!user) {
    throw ApiError.badRequest('Invalid or expired reset code', 'RESET_INVALID');
  }

  const record = await repository.findValidPasswordReset({ userId: user.id, code });
  if (!record) {
    throw ApiError.badRequest('Invalid or expired reset code', 'RESET_INVALID');
  }

  const passwordHash = await bcrypt.hash(newPassword, config.auth.bcryptRounds);
  await repository.updatePassword(user.id, passwordHash);
  await repository.deletePasswordResets(user.id); // consume the code

  return { message: 'Password has been reset. You can now log in.' };
}

module.exports = {
  signup,
  verifyEmail,
  login,
  requestPasswordReset,
  resetPassword,
};
