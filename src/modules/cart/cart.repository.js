'use strict';

const db = require('../../db/connection');

// Current per-store price/stock/availability for the requested products, joined
// to catalog fields (name/unit/step) for building the revalidated lines.
function findStoreProducts(storeId, productIds) {
  return db('store_products as sp')
    .join('products as p', 'p.id', 'sp.product_id')
    .where('sp.store_id', storeId)
    .whereIn('sp.product_id', productIds)
    .select(
      'sp.product_id',
      'p.name',
      'p.unit',
      'p.step',
      'sp.price',
      'sp.stock_qty',
      'sp.is_available'
    );
}

module.exports = { findStoreProducts };
