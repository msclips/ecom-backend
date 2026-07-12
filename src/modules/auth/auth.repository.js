'use strict';

const db = require('../../db/connection');

// Columns safe to read back for a user. password_hash is deliberately excluded
// from the default projection so it can't leak by accident.
const PUBLIC_USER_COLUMNS = [
  'id',
  'name',
  'email',
  'phone',
  'role',
  'is_verified',
  'created_at',
];

function findUserByEmail(email) {
  // Full row (incl. password_hash) — used internally by login/verify only.
  return db('users').where('email', email).first();
}

async function createUser({ name, email, passwordHash, phone }) {
  const [user] = await db('users')
    .insert({
      name,
      email,
      password_hash: passwordHash,
      phone,
      is_verified: false,
      role: 'customer',
    })
    .returning(PUBLIC_USER_COLUMNS);
  return user;
}

function setVerified(userId) {
  return db('users').where('id', userId).update({ is_verified: true });
}

function updatePassword(userId, passwordHash) {
  return db('users').where('id', userId).update({ password_hash: passwordHash });
}

// --- email_verifications ---------------------------------------------------
function createEmailVerification({ userId, code, expiresAt }) {
  return db('email_verifications').insert({
    user_id: userId,
    code,
    expires_at: expiresAt,
  });
}

function findValidEmailVerification({ userId, code }) {
  return db('email_verifications')
    .where({ user_id: userId, code })
    .andWhere('expires_at', '>', db.fn.now())
    .first();
}

function deleteEmailVerifications(userId) {
  return db('email_verifications').where('user_id', userId).del();
}

// --- password_resets -------------------------------------------------------
function createPasswordReset({ userId, code, expiresAt }) {
  return db('password_resets').insert({
    user_id: userId,
    code,
    expires_at: expiresAt,
  });
}

function findValidPasswordReset({ userId, code }) {
  return db('password_resets')
    .where({ user_id: userId, code })
    .andWhere('expires_at', '>', db.fn.now())
    .first();
}

function deletePasswordResets(userId) {
  return db('password_resets').where('user_id', userId).del();
}

module.exports = {
  PUBLIC_USER_COLUMNS,
  findUserByEmail,
  createUser,
  setVerified,
  updatePassword,
  createEmailVerification,
  findValidEmailVerification,
  deleteEmailVerifications,
  createPasswordReset,
  findValidPasswordReset,
  deletePasswordResets,
};
