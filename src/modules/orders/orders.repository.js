'use strict';

const db = require('../../db/connection');

// Mutating/locking helpers take an `exec` (a trx) so the service runs the whole
// order flow in one transaction. Read-only history helpers use the base db.

// --- placement reads (inside trx) -----------------------------------------
function findAddressForUser(exec, addressId, userId) {
  return exec('addresses').where({ id: addressId, user_id: userId }).first();
}

function findSlotForUpdate(exec, slotId, storeId) {
  // Lock the slot row so concurrent orders serialize on the capacity check.
  return exec('delivery_slots')
    .where({ id: slotId, store_id: storeId })
    .forUpdate()
    .first();
}

function countBookedForSlot(exec, slotId) {
  return exec('orders')
    .where('delivery_slot_id', slotId)
    .whereNot('status', 'cancelled')
    .count('* as c')
    .first()
    .then((r) => Number(r.c));
}

// Lock the store_products rows for the requested products so two concurrent
// orders can't both read the last unit and oversell.
function lockStoreProducts(exec, storeId, productIds) {
  return exec('store_products')
    .where('store_id', storeId)
    .whereIn('product_id', productIds)
    .forUpdate()
    .select('id', 'product_id', 'price', 'stock_qty', 'is_available');
}

function findProductsMeta(exec, productIds) {
  return exec('products').whereIn('id', productIds).select('id', 'name', 'unit', 'step');
}

// --- placement writes ------------------------------------------------------
function setStock(exec, storeProductId, newStock) {
  return exec('store_products')
    .where('id', storeProductId)
    .update({ stock_qty: newStock, updated_at: exec.fn.now() });
}

function insertOrder(exec, data) {
  return exec('orders').insert(data).returning('*').then((r) => r[0]);
}

function insertOrderItems(exec, rows) {
  return exec('order_items').insert(rows).returning('*');
}

// --- reads for history / detail / cancel ----------------------------------
function listOrdersForUser(userId) {
  return db('orders').where('user_id', userId).orderBy('created_at', 'desc').select('*');
}

function findItemsForOrders(orderIds) {
  return db('order_items').whereIn('order_id', orderIds).orderBy('id').select('*');
}

function findOrderForUser(exec, id, userId) {
  return exec('orders').where({ id, user_id: userId }).first();
}

// Order detail needs the address text and slot label/time for display, not
// just their ids — addresses/delivery_slots are FK-RESTRICTed from orders, so
// this join is always safe (the referenced rows can never have been deleted).
function findOrderWithDetailsForUser(exec, id, userId) {
  return exec('orders as o')
    .where({ 'o.id': id, 'o.user_id': userId })
    .join('addresses as a', 'a.id', 'o.address_id')
    .join('delivery_slots as ds', 'ds.id', 'o.delivery_slot_id')
    .first(
      'o.*',
      'a.line1 as address_line1',
      'a.line2 as address_line2',
      'a.city as address_city',
      'a.pincode as address_pincode',
      'ds.label as slot_label',
      'ds.start_time as slot_start_time',
      'ds.end_time as slot_end_time'
    );
}

function findItemsForOrder(exec, orderId) {
  return exec('order_items').where('order_id', orderId).orderBy('id').select('*');
}

function updateOrderStatus(exec, id, status) {
  return exec('orders').where('id', id).update({ status, updated_at: exec.fn.now() });
}

function addStock(exec, storeId, productId, qty) {
  return exec('store_products')
    .where({ store_id: storeId, product_id: productId })
    .update({ stock_qty: exec.raw('stock_qty + ?', [qty]), updated_at: exec.fn.now() });
}

module.exports = {
  findAddressForUser,
  findSlotForUpdate,
  countBookedForSlot,
  lockStoreProducts,
  findProductsMeta,
  setStock,
  insertOrder,
  insertOrderItems,
  listOrdersForUser,
  findItemsForOrders,
  findOrderForUser,
  findOrderWithDetailsForUser,
  findItemsForOrder,
  updateOrderStatus,
  addStock,
};
