'use strict';

const ApiError = require('../../common/ApiError');

// Validates the request SHAPE only. Prices are never taken from the client —
// the service recomputes everything from store_products.
function validateCartInput(body) {
  const storeId = body?.store_id;
  if (storeId === undefined || storeId === null || storeId === '') {
    throw ApiError.badRequest('store_id is required', 'STORE_ID_REQUIRED');
  }
  if (!Number.isInteger(storeId)) {
    throw ApiError.badRequest('store_id must be an integer', 'STORE_ID_INVALID');
  }

  if (!Array.isArray(body.items)) {
    throw ApiError.badRequest('items must be an array', 'ITEMS_INVALID');
  }

  const items = body.items.map((item, index) => {
    if (!item || !Number.isInteger(item.product_id)) {
      throw ApiError.badRequest(
        `items[${index}].product_id must be an integer`,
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

  return { storeId, items };
}

module.exports = { validateCartInput };
