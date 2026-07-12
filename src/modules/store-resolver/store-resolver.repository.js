'use strict';

const db = require('../../db/connection');

// DB access for resolving a store from a delivery pincode. Isolated here so a
// future multi-store nearest-match strategy only changes this query.
const STORE_COLUMNS = [
  's.id',
  's.name',
  's.slug',
  's.min_order_value',
  's.delivery_fee',
  's.free_delivery_over',
  's.cod_max_order_value',
  's.currency',
];

function findStoreByPincode(pincode) {
  return db('stores as s')
    .join('serviceable_areas as sa', 'sa.store_id', 's.id')
    .where('sa.pincode', pincode)
    .andWhere('s.is_active', true)
    .first(STORE_COLUMNS);
}

function findStoreById(id) {
  return db('stores as s')
    .where('s.id', id)
    .andWhere('s.is_active', true)
    .first(STORE_COLUMNS);
}

module.exports = { findStoreByPincode, findStoreById };
