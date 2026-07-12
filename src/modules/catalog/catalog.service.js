'use strict';

const repository = require('./catalog.repository');
const ApiError = require('../../common/ApiError');

// NUMERIC columns come back as strings from pg — convert to numbers for JSON.
function shapeProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    unit: row.unit,
    step: Number(row.step),
    image_url: row.image_url,
    price: Number(row.price),
    stock_qty: Number(row.stock_qty),
    is_available: row.is_available,
  };
}

function getCategories() {
  return repository.listCategories();
}

async function getProducts(params) {
  const rows = await repository.listProducts(params);
  return rows.map(shapeProduct);
}

async function getProduct(id, storeId) {
  const row = await repository.findProduct(id, storeId);
  if (!row) {
    throw ApiError.notFound(
      'Product not found for this store',
      'PRODUCT_NOT_FOUND'
    );
  }
  return shapeProduct(row);
}

module.exports = { getCategories, getProducts, getProduct };
