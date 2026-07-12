'use strict';

const db = require('../../db/connection');

// Full per-store catalog INCLUDING out-of-stock/unavailable rows — admin sees
// everything, unlike the public catalog (catalog.repository) which hides them.
function listStoreProducts(storeId) {
  return db('store_products as sp')
    .join('products as p', 'p.id', 'sp.product_id')
    .join('categories as c', 'c.id', 'p.category_id')
    .where('sp.store_id', storeId)
    .select(
      'sp.id as store_product_id',
      'p.id as product_id',
      'p.name',
      'c.id as category_id',
      'c.name as category',
      'p.unit',
      'p.step',
      'p.image_url',
      'p.min_qty',
      'sp.price',
      'sp.stock_qty',
      'sp.is_available'
    )
    .orderBy('p.name');
}

function findCategoryById(exec, id) {
  return exec('categories').where('id', id).first();
}

function findCategoryByName(exec, name) {
  return exec('categories').whereRaw('lower(name) = lower(?)', [name]).first();
}

function listCategories() {
  return db('categories').select('id', 'name').orderBy('name');
}

function insertCategory(data) {
  return db('categories').insert(data).returning(['id', 'name']).then((r) => r[0]);
}

function insertProduct(exec, data) {
  return exec('products').insert(data).returning('*').then((r) => r[0]);
}

function findProductById(exec, id) {
  return exec('products').where('id', id).first();
}

function updateProduct(exec, id, data) {
  return exec('products')
    .where('id', id)
    .update({ ...data, updated_at: exec.fn.now() })
    .returning('*')
    .then((r) => r[0]);
}

function insertStoreProduct(exec, data) {
  return exec('store_products').insert(data).returning('*').then((r) => r[0]);
}

function findStoreProductById(exec, id) {
  return exec('store_products').where('id', id).first();
}

function updateStoreProduct(exec, id, data) {
  return exec('store_products')
    .where('id', id)
    .update({ ...data, updated_at: exec.fn.now() })
    .returning('*')
    .then((r) => r[0]);
}

// Locks the requested store_products rows so a bulk update can't race a
// concurrent single-item edit; also lets the service detect missing ids before
// applying anything.
function lockStoreProductsByIds(exec, ids) {
  return exec('store_products').whereIn('id', ids).forUpdate().select('id');
}

module.exports = {
  listStoreProducts,
  findCategoryById,
  findCategoryByName,
  listCategories,
  insertCategory,
  insertProduct,
  findProductById,
  updateProduct,
  insertStoreProduct,
  findStoreProductById,
  updateStoreProduct,
  lockStoreProductsByIds,
};
