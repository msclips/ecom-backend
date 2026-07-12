'use strict';

const db = require('../../db/connection');
const ApiError = require('../../common/ApiError');
const ordersRepository = require('../orders/orders.repository');
const { STATUS, TRANSITIONS, shapeItem, restoreStockForItems } = require('../orders/orders.service');
const repository = require('./admin-orders.repository');

function fmtDate(value) {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return value;
}

// Same order shape as the customer-facing module, plus the customer's contact
// info — the operator calls the customer, so name/phone are always included.
function shapeAdminOrder(order, items) {
  return {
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
    customer: { name: order.customer_name, phone: order.customer_phone },
    items: items.map(shapeItem),
  };
}

async function listOrders({ storeId, status, date }) {
  const orders = await repository.listOrdersForStore({ storeId, status, date });
  if (orders.length === 0) return [];

  const items = await ordersRepository.findItemsForOrders(orders.map((o) => o.id));
  const itemsByOrder = new Map();
  for (const it of items) {
    if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
    itemsByOrder.get(it.order_id).push(it);
  }
  return orders.map((o) => shapeAdminOrder(o, itemsByOrder.get(o.id) || []));
}

async function getOrder(id) {
  const order = await repository.findOrderById(db, id);
  if (!order) {
    throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
  }
  const items = await ordersRepository.findItemsForOrder(db, id);
  return shapeAdminOrder(order, items);
}

// Advance status along the guarded pipeline defined in orders.service
// (pending -> confirmed -> packed -> out_for_delivery -> delivered), or cancel
// from any pre-delivery state. Illegal jumps/backwards moves are rejected.
//
// Cancelling restores stock and frees slot capacity in a transaction — reusing
// the SAME repository writes and restoreStockForItems() helper the customer
// cancel path (2.6) uses, so the mechanics are shared rather than duplicated.
// (It can't call the customer cancelOrder() directly: that function is scoped
// to req.user.id, and an admin is not the order's owner.)
async function updateStatus(id, targetStatus) {
  return db.transaction(async (trx) => {
    const order = await repository.findOrderById(trx, id);
    if (!order) {
      throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
    }

    const legalNext = TRANSITIONS[order.status] || [];
    if (!legalNext.includes(targetStatus)) {
      throw new ApiError(
        409,
        'ILLEGAL_STATUS_TRANSITION',
        `Cannot move order from "${order.status}" to "${targetStatus}"`
      );
    }

    if (targetStatus === STATUS.CANCELLED) {
      const items = await ordersRepository.findItemsForOrder(trx, id);
      await restoreStockForItems(trx, order.store_id, items);
    }

    await ordersRepository.updateOrderStatus(trx, id, targetStatus);

    const updated = await repository.findOrderById(trx, id);
    const items = await ordersRepository.findItemsForOrder(trx, id);
    return shapeAdminOrder(updated, items);
  });
}

module.exports = { listOrders, getOrder, updateStatus };
