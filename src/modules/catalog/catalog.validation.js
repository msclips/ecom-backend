'use strict';

const ApiError = require('../../common/ApiError');

// store_id is required for every store-scoped catalog read.
function validateStoreId(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('store_id is required', 'STORE_ID_REQUIRED');
  }
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest(
      'store_id must be a positive integer',
      'STORE_ID_INVALID'
    );
  }
  return Number(value);
}

function validateProductId(value) {
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest(
      'product id must be a positive integer',
      'PRODUCT_ID_INVALID'
    );
  }
  return Number(value);
}

module.exports = { validateStoreId, validateProductId };
