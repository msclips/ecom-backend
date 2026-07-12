'use strict';

const ApiError = require('../../common/ApiError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;
const MIN_PASSWORD_LENGTH = 8;

// Known disposable / temp-email providers (exact domains).
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'tempmail.com',
  'temp-mail.org',
  'trashmail.com',
  'getnada.com',
  'maildrop.cc',
  'sharklasers.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'discard.email',
]);

// Substring patterns so lookalike subdomains (e.g. foo.mailinator.com,
// anything containing "tempmail") are also caught.
const DISPOSABLE_PATTERNS = [
  'mailinator',
  'guerrillamail',
  '10minute',
  'yopmail',
  'tempmail',
  'temp-mail',
  'throwaway',
  'trashmail',
  'fakeinbox',
  'sharklasers',
];

function domainOf(email) {
  return String(email).split('@')[1]?.toLowerCase() || '';
}

function isDisposableEmail(email) {
  const domain = domainOf(email);
  if (!domain) return false;
  if (DISPOSABLE_DOMAINS.has(domain)) return true;
  return DISPOSABLE_PATTERNS.some((p) => domain.includes(p));
}

function requireString(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw ApiError.badRequest(`${field} is required`, 'FIELD_REQUIRED');
  }
  return value.trim();
}

function validateEmail(body) {
  const email = requireString(body, 'email').toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw ApiError.badRequest('email is not a valid email address', 'EMAIL_INVALID');
  }
  return email;
}

function validateSignup(body) {
  const name = requireString(body, 'name');
  const email = validateEmail(body);
  const password = requireString(body, 'password');
  const phone = requireString(body, 'phone');

  if (isDisposableEmail(email)) {
    throw ApiError.badRequest(
      'Disposable / temporary email addresses are not allowed',
      'EMAIL_DISPOSABLE'
    );
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw ApiError.badRequest(
      `password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      'PASSWORD_WEAK'
    );
  }
  if (!PHONE_RE.test(phone)) {
    throw ApiError.badRequest('phone must be 10 digits', 'PHONE_INVALID');
  }

  return { name, email, password, phone };
}

function validateVerifyEmail(body) {
  return { email: validateEmail(body), code: requireString(body, 'code') };
}

function validateLogin(body) {
  return { email: validateEmail(body), password: requireString(body, 'password') };
}

function validateRequestReset(body) {
  return { email: validateEmail(body) };
}

function validateResetPassword(body) {
  const email = validateEmail(body);
  const code = requireString(body, 'code');
  const newPassword = requireString(body, 'newPassword');
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw ApiError.badRequest(
      `newPassword must be at least ${MIN_PASSWORD_LENGTH} characters`,
      'PASSWORD_WEAK'
    );
  }
  return { email, code, newPassword };
}

module.exports = {
  validateSignup,
  validateVerifyEmail,
  validateLogin,
  validateRequestReset,
  validateResetPassword,
  isDisposableEmail,
};
