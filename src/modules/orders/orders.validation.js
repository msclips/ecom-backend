'use strict';

const ApiError = require('../../common/ApiError');

function validatePositiveInt(value, field, code) {
  if (value === undefined || value === null || value === '') {
    throw ApiError.badRequest(`${field} is required`, `${code}_REQUIRED`);
  }
  if (!Number.isInteger(value) || value <= 0) {
    throw ApiError.badRequest(`${field} must be a positive integer`, `${code}_INVALID`);
  }
  return value;
}

function validatePlaceOrder(body) {
  const addressId = validatePositiveInt(body?.address_id, 'address_id', 'ADDRESS_ID');
  const slotId = validatePositiveInt(body?.slot_id, 'slot_id', 'SLOT_ID');

  if (!Array.isArray(body.items) || body.items.length === 0) {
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

  let codNote = null;
  if (body.cod_note !== undefined && body.cod_note !== null) {
    if (typeof body.cod_note !== 'string') {
      throw ApiError.badRequest('cod_note must be a string', 'COD_NOTE_INVALID');
    }
    codNote = body.cod_note.trim().slice(0, 500) || null;
  }

  return { address_id: addressId, slot_id: slotId, items, cod_note: codNote };
}

function validateOrderId(value) {
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('order id must be a positive integer', 'ORDER_ID_INVALID');
  }
  return Number(value);
}

module.exports = { validatePlaceOrder, validateOrderId };
