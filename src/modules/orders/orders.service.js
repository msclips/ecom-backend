'use strict';

const db = require('../../db/connection');
const ApiError = require('../../common/ApiError');
const { revalidateCart, round2 } = require('../../common/pricing');
const storeResolver = require('../store-resolver/store-resolver.service');
const cartService = require('../cart/cart.service');
const { sendMail } = require('../../utils/mailer');
const repository = require('./orders.repository');

// Order lifecycle. This is the single source of truth for status values and
// legal transitions — both the customer cancel path (below) and the admin
// status-management module (3.3) import STATUS/TRANSITIONS from here so the
// two stay consistent.
const STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

// Legal forward step in the fulfillment pipeline, plus cancellation from any
// pre-delivery state. Terminal states (delivered, cancelled) have none — no
// jumps, no going backwards.
const TRANSITIONS = {
  [STATUS.PENDING]: [STATUS.CONFIRMED, STATUS.CANCELLED],
  [STATUS.CONFIRMED]: [STATUS.PACKED, STATUS.CANCELLED],
  [STATUS.PACKED]: [STATUS.OUT_FOR_DELIVERY, STATUS.CANCELLED],
  [STATUS.OUT_FOR_DELIVERY]: [STATUS.DELIVERED, STATUS.CANCELLED],
  [STATUS.DELIVERED]: [],
  [STATUS.CANCELLED]: [],
};

// Customer self-service cancel is allowed only "before PACKED" — i.e. while
// the order is still pending or confirmed.
const CUSTOMER_CANCELLABLE_STATUSES = new Set([STATUS.PENDING, STATUS.CONFIRMED]);

// Restores stock for every line of a cancelled order. Shared by the customer
// cancel path (below) and the admin cancel path (3.3) so stock-restore
// mechanics are never duplicated.
async function restoreStockForItems(trx, storeId, items) {
  for (const it of items) {
    // product_id may be null if the product was later deleted; skip restore.
    if (it.product_id != null) {
      await repository.addStock(trx, storeId, it.product_id, Number(it.quantity));
    }
  }
}

function fmtDate(value) {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return value; // pg may already hand back a 'YYYY-MM-DD' string
}

function shapeItem(it) {
  return {
    product_id: it.product_id,
    product_name: it.product_name,
    unit: it.unit,
    quantity: Number(it.quantity),
    price_at_order: Number(it.unit_price),
    line_total: Number(it.line_total),
  };
}

function shapeOrder(order, items) {
  const shaped = {
    id: order.id,
    store_id: order.store_id,
    status: order.status,
    payment_method: order.payment_method,
    delivery_date: fmtDate(order.delivery_date),
    delivery_slot_id: order.delivery_slot_id,
    address_id: order.address_id,
    subtotal: Number(order.subtotal),
    delivery_fee: Number(order.delivery_fee),
    total: Number(order.total),
    cod_note: order.cod_note,
    created_at: order.created_at,
    items: items.map(shapeItem),
  };

  // Present only on rows loaded via findOrderWithDetailsForUser (order
  // detail) — list/place/cancel/reorder don't need this and skip the join.
  if (order.address_line1 !== undefined) {
    shaped.address = {
      line1: order.address_line1,
      line2: order.address_line2,
      city: order.address_city,
      pincode: order.address_pincode,
    };
  }
  if (order.slot_label !== undefined) {
    shaped.slot = {
      label: order.slot_label,
      start_time: order.slot_start_time,
      end_time: order.slot_end_time,
    };
  }

  return shaped;
}

// Dev notification hook: order confirmation to the customer + an operator alert.
async function notifyOrderPlaced(order, address) {
  await sendMail({
    to: `user#${order.user_id}`,
    subject: `FreshCart order #${order.id} confirmed (COD)`,
    text: `Your order #${order.id} for ₹${order.total} is confirmed. Delivery on ${fmtDate(order.delivery_date)}. Pay cash on delivery.`,
  });
  await sendMail({
    to: 'operations@freshcart.local',
    subject: `[ALERT] New COD order #${order.id}`,
    text: `Order #${order.id} placed. Total ₹${order.total}, slot ${order.delivery_slot_id}, deliver to pincode ${address.pincode}.`,
  });
}

// Place a COD order. Everything below runs in ONE transaction; any throw rolls
// the whole thing back so an order is never half-created and stock is never
// left decremented without an order.
async function placeOrder(userId, { address_id, slot_id, items, cod_note }) {
  const placed = await db.transaction(async (trx) => {
    // 1. Load the user's address, re-resolve the store from its pincode.
    const address = await repository.findAddressForUser(trx, address_id, userId);
    if (!address) {
      throw ApiError.notFound('Address not found', 'ADDRESS_NOT_FOUND');
    }
    const store = await storeResolver.getStoreForPincode(address.pincode);
    if (!store) {
      throw new ApiError(
        422,
        'PINCODE_UNSERVICEABLE',
        `We don't deliver to pincode ${address.pincode} yet`
      );
    }

    // 2. Lock the store_products rows and re-validate every item server-side.
    const productIds = items.map((i) => i.product_id);
    const locked = await repository.lockStoreProducts(trx, store.id, productIds);
    const meta = await repository.findProductsMeta(trx, productIds);
    const metaById = new Map(meta.map((m) => [m.id, m]));
    const storeProductRows = locked.map((l) => ({
      product_id: l.product_id,
      store_product_id: l.id,
      price: l.price,
      stock_qty: l.stock_qty,
      is_available: l.is_available,
      name: metaById.get(l.product_id)?.name,
      unit: metaById.get(l.product_id)?.unit,
      step: metaById.get(l.product_id)?.step,
    }));

    const priced = revalidateCart({ store, storeProductRows, items });
    if (!priced.allAvailable) {
      throw new ApiError(
        409,
        'ITEMS_UNAVAILABLE',
        'One or more items are unavailable, out of stock, or exceed available stock',
        priced.warnings
      );
    }

    // 3. Minimum order value.
    if (!priced.meetsMinimum) {
      throw new ApiError(
        422,
        'BELOW_MINIMUM',
        `Order subtotal ${priced.subtotal} is below the minimum order value of ${store.min_order_value}`
      );
    }

    // 4. delivery_fee + total already computed by revalidateCart.
    // 5. COD cap.
    if (priced.total > store.cod_max_order_value) {
      throw new ApiError(
        422,
        'COD_CAP_EXCEEDED',
        `Order total ${priced.total} exceeds the COD limit of ${store.cod_max_order_value}`
      );
    }

    // 6. Slot capacity (slot row locked above via findSlotForUpdate).
    const slot = await repository.findSlotForUpdate(trx, slot_id, store.id);
    if (!slot) {
      throw ApiError.notFound('Delivery slot not found', 'SLOT_NOT_FOUND');
    }
    const booked = await repository.countBookedForSlot(trx, slot_id);
    if (booked >= slot.capacity) {
      throw new ApiError(409, 'SLOT_FULL', `Delivery slot "${slot.label}" is full`);
    }

    // 7. Decrement stock for each line (from the locked rows).
    const spByProduct = new Map(storeProductRows.map((r) => [r.product_id, r]));
    for (const line of priced.items) {
      const sp = spByProduct.get(line.product_id);
      const newStock = round2(Number(sp.stock_qty) - line.qty);
      await repository.setStock(trx, sp.store_product_id, newStock);
    }

    // 8. Create the order + snapshotted items (name/unit/qty/price_at_order).
    const order = await repository.insertOrder(trx, {
      store_id: store.id,
      user_id: userId,
      address_id: address.id,
      delivery_slot_id: slot.id,
      delivery_date: slot.delivery_date,
      status: STATUS.PENDING,
      payment_method: 'cod',
      subtotal: priced.subtotal,
      delivery_fee: priced.delivery_fee,
      total: priced.total,
      cod_note: cod_note ?? null,
    });
    const itemRows = priced.items.map((line) => ({
      order_id: order.id,
      product_id: line.product_id,
      product_name: line.name,
      unit: line.unit,
      unit_price: line.price, // price_at_order
      quantity: line.qty, // bill the ordered quantity (no re-weighing)
      line_total: line.line_total,
    }));
    const orderItems = await repository.insertOrderItems(trx, itemRows);

    return { order, orderItems, address };
  });

  // 9. Notify AFTER the transaction commits — a notification failure must never
  //    roll back a committed order, so it runs outside the txn and is swallowed.
  try {
    await notifyOrderPlaced(placed.order, placed.address);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(
      `Order #${placed.order.id} committed but notification failed:`,
      err.message
    );
  }

  return shapeOrder(placed.order, placed.orderItems);
}

async function listOrders(userId) {
  const orders = await repository.listOrdersForUser(userId);
  if (orders.length === 0) return [];
  const items = await repository.findItemsForOrders(orders.map((o) => o.id));
  const itemsByOrder = new Map();
  for (const it of items) {
    if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
    itemsByOrder.get(it.order_id).push(it);
  }
  return orders.map((o) => shapeOrder(o, itemsByOrder.get(o.id) || []));
}

async function getOrder(userId, id) {
  const order = await repository.findOrderWithDetailsForUser(db, id, userId);
  if (!order) {
    throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
  }
  const items = await repository.findItemsForOrder(db, id);
  return shapeOrder(order, items);
}

// Cancel an order (only before PACKED, i.e. from pending/confirmed). Restores
// stock and frees the slot (freeing happens implicitly: cancelled orders no
// longer count toward capacity — see countBookedForSlot).
async function cancelOrder(userId, id) {
  return db.transaction(async (trx) => {
    const order = await repository.findOrderForUser(trx, id, userId);
    if (!order) {
      throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
    }
    if (!CUSTOMER_CANCELLABLE_STATUSES.has(order.status)) {
      throw new ApiError(
        409,
        'ORDER_NOT_CANCELLABLE',
        `Order in status "${order.status}" can no longer be cancelled`
      );
    }

    const items = await repository.findItemsForOrder(trx, id);
    await restoreStockForItems(trx, order.store_id, items);
    await repository.updateOrderStatus(trx, id, STATUS.CANCELLED);

    const updated = await repository.findOrderForUser(trx, id, userId);
    return shapeOrder(updated, items);
  });
}

// Reorder: rebuild the cart from the order's snapshotted lines and re-validate
// it against CURRENT prices/stock (reusing cart 2.5). Does NOT place an order.
async function reorder(userId, id) {
  const order = await repository.findOrderForUser(db, id, userId);
  if (!order) {
    throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
  }
  const items = await repository.findItemsForOrder(db, id);
  const cartItems = items
    .filter((it) => it.product_id != null)
    .map((it) => ({ product_id: it.product_id, qty: Number(it.quantity) }));

  return cartService.validateCart({ storeId: order.store_id, items: cartItems });
}

module.exports = {
  placeOrder,
  listOrders,
  getOrder,
  cancelOrder,
  reorder,
  // Exported for the admin order-management module (3.3) so it stays in sync
  // with the same status pipeline and stock-restore mechanics.
  STATUS,
  TRANSITIONS,
  shapeItem,
  restoreStockForItems,
};
