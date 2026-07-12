'use strict';

const db = require('../../db/connection');

// Columns returned to callers. Mutating helpers take an `exec` (db or trx) so
// the service can orchestrate multi-statement transactions while all DB access
// still lives here.
const COLUMNS = ['id', 'user_id', 'line1', 'line2', 'city', 'pincode', 'is_default', 'created_at'];

function listByUser(userId) {
  return db('addresses')
    .where('user_id', userId)
    .orderBy([
      { column: 'is_default', order: 'desc' },
      { column: 'id', order: 'asc' },
    ])
    .select(COLUMNS);
}

function findForUser(exec, id, userId) {
  return exec('addresses').where({ id, user_id: userId }).first(COLUMNS);
}

function countForUser(exec, userId) {
  return exec('addresses')
    .where('user_id', userId)
    .count('* as c')
    .first()
    .then((r) => Number(r.c));
}

function clearDefault(exec, userId) {
  return exec('addresses').where('user_id', userId).update({ is_default: false });
}

function insert(exec, data) {
  return exec('addresses').insert(data).returning(COLUMNS).then((r) => r[0]);
}

function updateForUser(exec, id, userId, data) {
  return exec('addresses')
    .where({ id, user_id: userId })
    .update(data)
    .returning(COLUMNS)
    .then((r) => r[0]);
}

function deleteForUser(exec, id, userId) {
  return exec('addresses').where({ id, user_id: userId }).del();
}

function findMostRecentOther(exec, userId, excludeId) {
  return exec('addresses')
    .where('user_id', userId)
    .whereNot('id', excludeId)
    .orderBy('id', 'desc')
    .first(COLUMNS);
}

module.exports = {
  COLUMNS,
  listByUser,
  findForUser,
  countForUser,
  clearDefault,
  insert,
  updateForUser,
  deleteForUser,
  findMostRecentOther,
};
