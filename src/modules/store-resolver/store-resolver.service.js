'use strict';

const repository = require('./store-resolver.repository');

// Convert NUMERIC columns (returned as strings by pg) into JSON numbers so the
// store config is a clean, typed object everywhere it's used.
function shapeStore(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    min_order_value: Number(row.min_order_value),
    delivery_fee: Number(row.delivery_fee),
    free_delivery_over: Number(row.free_delivery_over),
    cod_max_order_value: Number(row.cod_max_order_value),
    currency: row.currency,
  };
}

// Single source of truth for "which store serves this pincode". Returns the
// store with its full ordering config, or null if none is serviceable.
async function getStoreForPincode(pincode) {
  const row = await repository.findStoreByPincode(pincode);
  return row ? shapeStore(row) : null;
}

// Fetch an active store by id with the same config shape. Used by store-scoped
// features (cart, orders) that already know the store_id.
async function getStoreById(id) {
  const row = await repository.findStoreById(id);
  return row ? shapeStore(row) : null;
}

module.exports = { getStoreForPincode, getStoreById };
