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

function validateDate(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('date is required', 'DATE_REQUIRED');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    throw ApiError.badRequest('date must be in YYYY-MM-DD format', 'DATE_INVALID');
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw ApiError.badRequest('date is not a valid calendar date', 'DATE_INVALID');
  }
  return value;
}

module.exports = { validateStoreId, validateDate };
