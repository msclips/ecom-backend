'use strict';

const ApiError = require('../../common/ApiError');
const { STATUS } = require('../orders/orders.service');

const VALID_STATUSES = new Set(Object.values(STATUS));

function validateStoreId(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('store_id is required', 'STORE_ID_REQUIRED');
  }
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('store_id must be a positive integer', 'STORE_ID_INVALID');
  }
  return Number(value);
}

function validateOrderId(value) {
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('order id must be a positive integer', 'ORDER_ID_INVALID');
  }
  return Number(value);
}

function validateStatusFilter(value) {
  if (value === undefined || value === '') return null;
  if (!VALID_STATUSES.has(value)) {
    throw ApiError.badRequest(
      `status must be one of: ${[...VALID_STATUSES].join(', ')}`,
      'STATUS_INVALID'
    );
  }
  return value;
}

function validateDateFilter(value) {
  if (value === undefined || value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    throw ApiError.badRequest('date must be in YYYY-MM-DD format', 'DATE_INVALID');
  }
  return value;
}

function validateStatusUpdate(body) {
  const status = body?.status;
  if (typeof status !== 'string' || !VALID_STATUSES.has(status)) {
    throw ApiError.badRequest(
      `status must be one of: ${[...VALID_STATUSES].join(', ')}`,
      'STATUS_INVALID'
    );
  }
  return status;
}

module.exports = {
  validateStoreId,
  validateOrderId,
  validateStatusFilter,
  validateDateFilter,
  validateStatusUpdate,
};
