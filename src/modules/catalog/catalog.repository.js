'use strict';

const db = require('../../db/connection');

// Base query: products joined to their per-store row (price/stock/availability)
// and category. Every catalog read is store-scoped, so store_id is required.
function baseProductQuery(storeId) {
  return db('products as p')
    .join('store_products as sp', 'sp.product_id', 'p.id')
    .join('categories as c', 'c.id', 'p.category_id')
    .where('sp.store_id', storeId)
    .select(
      'p.id',
      'p.name',
      'c.name as category',
      'p.unit',
      'p.step',
      'p.image_url',
      'p.min_qty',
      'sp.price',
      'sp.stock_qty',
      'sp.is_available'
    );
}

function listCategories() {
  return db('categories').select('id', 'name').orderBy('name');
}

function listProducts({ storeId, category, search, includeOutOfStock }) {
  const query = baseProductQuery(storeId);

  if (category) {
    // Accept either a category id or a (case-insensitive) name.
    if (/^\d+$/.test(String(category))) {
      query.andWhere('c.id', Number(category));
    } else {
      query.whereRaw('lower(c.name) = lower(?)', [category]);
    }
  }

  if (search) {
    query.whereRaw('p.name ilike ?', [`%${search}%`]);
  }

  if (!includeOutOfStock) {
    query.andWhere('sp.is_available', true).andWhere('sp.stock_qty', '>', 0);
  }

  return query.orderBy('p.name');
}

function findProduct(id, storeId) {
  return baseProductQuery(storeId).andWhere('p.id', id).first();
}

module.exports = { listCategories, listProducts, findProduct };
