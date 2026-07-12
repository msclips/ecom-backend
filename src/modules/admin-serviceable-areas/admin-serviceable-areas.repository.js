'use strict';

const db = require('../../db/connection');

function listForStore(storeId) {
  return db('serviceable_areas')
    .where('store_id', storeId)
    .select('id', 'store_id', 'pincode', 'created_at')
    .orderBy('pincode');
}

function insert(data) {
  return db('serviceable_areas')
    .insert(data)
    .returning(['id', 'store_id', 'pincode', 'created_at'])
    .then((r) => r[0]);
}

function findById(id) {
  return db('serviceable_areas').where('id', id).first();
}

function deleteById(id) {
  return db('serviceable_areas').where('id', id).del();
}

module.exports = { listForStore, insert, findById, deleteById };
