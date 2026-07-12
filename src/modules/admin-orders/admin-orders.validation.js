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

function validatePositiveInt(value, field, code) {
  if (value === undefined || value === null || value === '') {
    throw ApiError.badRequest(`${field} is required`, `${code}_REQUIRED`);
  }
  if (!Number.isInteger(Number(value)) || Number(value) <= 0) {
    throw ApiError.badRequest(`${field} must be a positive integer`, `${code}_INVALID`);
  }
  return Number(value);
}

function validateCreateOrder(body) {
  const userId = validatePositiveInt(body?.user_id, 'user_id', 'USER_ID');
  const addressId = body?.address_id !== undefined && body?.address_id !== null && body?.address_id !== '' 
    ? validatePositiveInt(body.address_id, 'address_id', 'ADDRESS_ID') 
    : null;
  const slotId = body?.slot_id !== undefined && body?.slot_id !== null && body?.slot_id !== '' 
    ? validatePositiveInt(body.slot_id, 'slot_id', 'SLOT_ID') 
    : null;

  if (!Array.isArray(body?.items) || body.items.length === 0) {
    throw ApiError.badRequest('items must be a non-empty array', 'ITEMS_INVALID');
  }
  const items = body.items.map((item, index) => {
    if (!item || !Number.isInteger(item.product_id) || item.product_id <= 0) {
      throw ApiError.badRequest(
        `items[${index}].product_id must be a positive integer`,
        'ITEM_PRODUCT_ID_INVALID'
      );
    }
    const qty = Number(item.qty);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw ApiError.badRequest(
        `items[${index}].qty must be a positive number`,
        'ITEM_QTY_INVALID'
      );
    }
    return { product_id: item.product_id, qty };
  });

  return { user_id: userId, address_id: addressId, slot_id: slotId, items };
}

module.exports = {
  validateStoreId,
  validateOrderId,
  validateStatusFilter,
  validateDateFilter,
  validateStatusUpdate,
  validateCreateOrder,
  validatePositiveInt
};
