'use strict';

// Central config. Reads process.env exactly once and exports a typed, frozen
// config object. Everything else imports from here instead of touching
// process.env directly, so env access is documented in one place.
//
// (knexfile.js stays standalone because the Knex CLI loads it directly, but the
// running app reads all its settings through this module.)

require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function intFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

const config = Object.freeze({
  env: process.env.NODE_ENV || 'development',
  port: intFromEnv('PORT', 3000),

  jwt: Object.freeze({
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  }),

  auth: Object.freeze({
    bcryptRounds: intFromEnv('BCRYPT_ROUNDS', 10),
    emailVerificationTtlMinutes: intFromEnv('EMAIL_VERIFICATION_TTL_MINUTES', 60),
    passwordResetTtlMinutes: intFromEnv('PASSWORD_RESET_TTL_MINUTES', 30),
  }),

  rateLimit: Object.freeze({
    windowMs: intFromEnv('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    max: intFromEnv('RATE_LIMIT_MAX', 10),
  }),

  // Origin the frontend dev server runs on; the browser blocks cross-origin
  // fetches without this.
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
});

module.exports = config;
