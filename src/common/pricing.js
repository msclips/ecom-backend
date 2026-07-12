'use strict';

// Round to 2 decimals (money) avoiding binary float drift.
function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// Pure, DB-free cart revalidation shared by cart validation (2.5) and order
// placement (2.6). Given the store config, the CURRENT store_products rows for
// the requested products, and the requested items, it recomputes every line
// total and the subtotal from server data — client prices are never used.
//
// Inputs:
//   store            - { min_order_value, delivery_fee, free_delivery_over, ... }
//   storeProductRows - [{ product_id, name, unit, step, price, stock_qty, is_available }]
//   items            - [{ product_id, qty }]
//
// Returns { items, subtotal, delivery_fee, total, meetsMinimum, allAvailable, warnings }.
function revalidateCart({ store, storeProductRows, items }) {
  const byProductId = new Map(storeProductRows.map((r) => [r.product_id, r]));

  const warnings = [];
  let subtotal = 0;
  let allAvailable = true;

  const revalidated = items.map((item) => {
    const sp = byProductId.get(item.product_id);

    if (!sp) {
      allAvailable = false;
      warnings.push({
        product_id: item.product_id,
        code: 'UNKNOWN_ITEM',
        message: `Product ${item.product_id} is not carried by this store`,
      });
      return {
        product_id: item.product_id,
        qty: item.qty,
        available: false,
        reason: 'UNKNOWN_ITEM',
        line_total: 0,
      };
    }

    const price = Number(sp.price);
    const stock = Number(sp.stock_qty);
    let available = true;
    let reason = null;

    if (!sp.is_available) {
      available = false;
      reason = 'UNAVAILABLE';
      warnings.push({
        product_id: item.product_id,
        code: 'UNAVAILABLE',
        message: `${sp.name} is currently unavailable`,
      });
    } else if (stock <= 0) {
      available = false;
      reason = 'OUT_OF_STOCK';
      warnings.push({
        product_id: item.product_id,
        code: 'OUT_OF_STOCK',
        message: `${sp.name} is out of stock`,
      });
    } else if (item.qty > stock) {
      available = false;
      reason = 'OVER_STOCK';
      warnings.push({
        product_id: item.product_id,
        code: 'OVER_STOCK',
        message: `Only ${stock} ${sp.unit} of ${sp.name} available (requested ${item.qty})`,
      });
    }

    if (!available) {
      allAvailable = false;
    }

    const lineTotal = available ? round2(price * item.qty) : 0;
    if (available) {
      subtotal = round2(subtotal + lineTotal);
    }

    return {
      product_id: item.product_id,
      name: sp.name,
      unit: sp.unit,
      step: Number(sp.step),
      qty: item.qty,
      price,
      line_total: lineTotal,
      available,
      reason,
    };
  });

  subtotal = round2(subtotal);
  const meetsMinimum = subtotal >= Number(store.min_order_value);
  const deliveryFee = subtotal >= Number(store.free_delivery_over) ? 0 : Number(store.delivery_fee);
  const total = round2(subtotal + deliveryFee);

  return {
    items: revalidated,
    subtotal,
    delivery_fee: deliveryFee,
    total,
    meetsMinimum,
    allAvailable,
    warnings,
  };
}

module.exports = { round2, revalidateCart };
