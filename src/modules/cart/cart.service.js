'use strict';

const ApiError = require('../../common/ApiError');
const { revalidateCart } = require('../../common/pricing');
const storeResolver = require('../store-resolver/store-resolver.service');
const repository = require('./cart.repository');

// Recomputes a cart entirely server-side using the shared revalidation logic
// (also used by order placement). Client-supplied prices are ignored.
async function validateCart({ storeId, items }) {
  const store = await storeResolver.getStoreById(storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }

  const productIds = items.map((i) => i.product_id);
  const rows = productIds.length
    ? await repository.findStoreProducts(storeId, productIds)
    : [];

  const result = revalidateCart({ store, storeProductRows: rows, items });

  if (!result.meetsMinimum) {
    result.warnings.push({
      code: 'BELOW_MINIMUM',
      message: `Subtotal ${result.subtotal} is below the minimum order value of ${store.min_order_value}`,
    });
  }

  return {
    store_id: storeId,
    currency: store.currency,
    items: result.items,
    subtotal: result.subtotal,
    delivery_fee: result.delivery_fee,
    total: result.total,
    meetsMinimum: result.meetsMinimum,
    warnings: result.warnings,
  };
}

module.exports = { validateCart };
