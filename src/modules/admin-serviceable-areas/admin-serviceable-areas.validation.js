'use strict';

const ApiError = require('../../common/ApiError');

function validateStoreId(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('store_id is required', 'STORE_ID_REQUIRED');
  }
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('store_id must be a positive integer', 'STORE_ID_INVALID');
  }
  return Number(value);
}

function validatePincode(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('pincode is required', 'PINCODE_REQUIRED');
  }
  if (!/^\d{6}$/.test(String(value))) {
    throw ApiError.badRequest('pincode must be exactly 6 digits', 'PINCODE_INVALID');
  }
  return String(value);
}

function validateCreate(body) {
  return {
    storeId: validateStoreId(body?.store_id),
    pincode: validatePincode(body?.pincode),
  };
}

function validateId(value) {
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('id must be a positive integer', 'ID_INVALID');
  }
  return Number(value);
}

module.exports = { validateStoreId, validatePincode, validateCreate, validateId };
