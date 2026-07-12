'use strict';

const db = require('../../db/connection');
const ApiError = require('../../common/ApiError');
const ordersRepository = require('../orders/orders.repository');
const { STATUS, TRANSITIONS, shapeItem, restoreStockForItems } = require('../orders/orders.service');
const repository = require('./admin-orders.repository');
const storeResolver = require('../store-resolver/store-resolver.service');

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
    order_type: order.order_type, // Expose order_type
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

async function listCustomers() {
  return repository.listCustomers();
}

async function listCustomerAddresses(userId) {
  return repository.listCustomerAddresses(userId);
}

async function createOrder(adminUserId, { user_id, address_id, slot_id, items }) {
  const placed = await db.transaction(async (trx) => {
    // Resolve store
    const store = await db('stores').transacting(trx).first();
    if (!store) {
      throw new ApiError(500, 'NO_STORES_FOUND', 'No stores configured in system');
    }

    // 1. Resolve address: either user_id's first address, or create a pickup address
    let address = null;
    if (address_id) {
      address = await ordersRepository.findAddressForUser(trx, address_id, user_id);
    } else {
      address = await db('addresses').transacting(trx).where('user_id', user_id).first();
    }

    if (!address) {
      // Find a serviceable area for this store
      const area = await db('serviceable_areas').transacting(trx).where('store_id', store.id).first();
      const pincode = area ? area.pincode : '380015';
      const [newAddress] = await db('addresses').transacting(trx).insert({
        user_id,
        line1: 'Store Pickup',
        city: 'Ahmedabad',
        pincode: pincode
      }).returning('*');
      address = newAddress;
    }

    // 2. Lock the store_products rows and re-validate every item server-side.
    const productIds = items.map((i) => i.product_id);
    const locked = await ordersRepository.lockStoreProducts(trx, store.id, productIds);
    const meta = await ordersRepository.findProductsMeta(trx, productIds);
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

    const { revalidateCart, round2 } = require('../../common/pricing');
    const priced = revalidateCart({ store, storeProductRows, items });
    if (!priced.allAvailable) {
      throw new ApiError(
        409,
        'ITEMS_UNAVAILABLE',
        'One or more items are unavailable, out of stock, or exceed available stock',
        priced.warnings
      );
    }

    // 3. Slot check (no strict capacity booking limit check since it's admin-completed checkout, but check existence)
    let slot = null;
    if (slot_id) {
      slot = await ordersRepository.findSlotForUpdate(trx, slot_id, store.id);
    } else {
      slot = await db('delivery_slots').transacting(trx).where('store_id', store.id).first();
    }
    if (!slot) {
      throw ApiError.notFound('Delivery slot not found', 'SLOT_NOT_FOUND');
    }

    // 4. Decrement stock for each line
    const spByProduct = new Map(storeProductRows.map((r) => [r.product_id, r]));
    for (const line of priced.items) {
      const sp = spByProduct.get(line.product_id);
      const newStock = round2(Number(sp.stock_qty) - line.qty);
      await ordersRepository.setStock(trx, sp.store_product_id, newStock);
    }

    // 5. Create order: status: delivered (completed), order_type: 2
    const order = await ordersRepository.insertOrder(trx, {
      store_id: store.id,
      user_id,
      address_id: address.id,
      delivery_slot_id: slot.id,
      delivery_date: slot.delivery_date,
      status: STATUS.DELIVERED, // directly DELIVERED (completed)
      payment_method: 'cod',
      subtotal: priced.subtotal,
      delivery_fee: 0,
      total: priced.subtotal,
      order_type: 2,
    });

    const itemRows = priced.items.map((line) => ({
      order_id: order.id,
      product_id: line.product_id,
      product_name: line.name,
      unit: line.unit,
      unit_price: line.price,
      quantity: line.qty,
      line_total: line.line_total,
    }));
    await ordersRepository.insertOrderItems(trx, itemRows);

    return { order, items: itemRows };
  });

  // Re-fetch with details to return shapeAdminOrder format
  const fetchedOrder = await repository.findOrderById(db, placed.order.id);
  const fetchedItems = await ordersRepository.findItemsForOrder(db, placed.order.id);
  return shapeAdminOrder(fetchedOrder, fetchedItems);
}

module.exports = {
  listOrders,
  getOrder,
  updateStatus,
  listCustomers,
  listCustomerAddresses,
  createOrder,
};
