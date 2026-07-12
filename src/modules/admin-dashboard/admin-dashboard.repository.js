'use strict';

const db = require('../../db/connection');

function getOrdersCountInRange(storeId, startDate, endDate, orderType) {
  const query = db('orders')
    .where('store_id', storeId)
    .where('created_at', '>=', startDate)
    .where('created_at', '<=', endDate);

  if (orderType) {
    query.where('order_type', orderType);
  }

  return query
    .count('id as count')
    .first()
    .then((r) => parseInt(r?.count || 0, 10));
}

function getProductsCount(storeId) {
  return db('store_products')
    .where('store_id', storeId)
    .count('id as count')
    .first()
    .then((r) => parseInt(r?.count || 0, 10));
}

function getActiveSlotsCount(storeId) {
  return db('delivery_slots')
    .where('store_id', storeId)
    .count('id as count')
    .first()
    .then((r) => parseInt(r?.count || 0, 10));
}

function getServiceablePincodesCount(storeId) {
  return db('serviceable_areas')
    .where('store_id', storeId)
    .count('id as count')
    .first()
    .then((r) => parseInt(r?.count || 0, 10));
}

function getSalesByDay(storeId, startDate, endDate, orderType) {
  const query = db('orders')
    .where('store_id', storeId)
    .where('created_at', '>=', startDate)
    .where('created_at', '<=', endDate);

  if (orderType) {
    query.where('order_type', orderType);
  }

  return query
    .select(
      db.raw("date(created_at) as sales_date"),
      db.raw('coalesce(sum(total), 0)::float as sales')
    )
    .groupBy('sales_date')
    .orderBy('sales_date');
}

function getItemWiseSalesReport(storeId, startDate, endDate, orderType) {
  const query = db('order_items as oi')
    .join('orders as o', 'o.id', 'oi.order_id')
    .where('o.store_id', storeId)
    .where('o.created_at', '>=', startDate)
    .where('o.created_at', '<=', endDate);

  if (orderType) {
    query.where('o.order_type', orderType);
  }

  return query
    .select(
      'oi.product_name',
      'oi.unit',
      db.raw('coalesce(sum(oi.quantity), 0)::float as total_qty'),
      db.raw('coalesce(sum(oi.line_total), 0)::float as total_sales')
    )
    .groupBy('oi.product_name', 'oi.unit')
    .orderBy('total_sales', 'desc');
}

function getCategoryWiseSalesReport(storeId, startDate, endDate, orderType) {
  const query = db('order_items as oi')
    .join('orders as o', 'o.id', 'oi.order_id')
    .join('products as p', 'p.id', 'oi.product_id')
    .join('categories as c', 'c.id', 'p.category_id')
    .where('o.store_id', storeId)
    .where('o.created_at', '>=', startDate)
    .where('o.created_at', '<=', endDate);

  if (orderType) {
    query.where('o.order_type', orderType);
  }

  return query
    .select(
      'c.name as category_name',
      db.raw('coalesce(sum(oi.quantity), 0)::float as total_qty'),
      db.raw('coalesce(sum(oi.line_total), 0)::float as total_sales')
    )
    .groupBy('c.name')
    .orderBy('total_sales', 'desc');
}

function getPincodeWiseSalesReport(storeId, startDate, endDate, orderType) {
  const query = db('orders as o')
    .join('addresses as a', 'a.id', 'o.address_id')
    .where('o.store_id', storeId)
    .where('o.created_at', '>=', startDate)
    .where('o.created_at', '<=', endDate);

  if (orderType) {
    query.where('o.order_type', orderType);
  }

  return query
    .select(
      'a.pincode',
      db.raw('count(o.id)::int as orders_count'),
      db.raw('coalesce(sum(o.total), 0)::float as total_sales')
    )
    .groupBy('a.pincode')
    .orderBy('total_sales', 'desc');
}

function getFulfillmentStats(storeId, startDate, endDate, orderType) {
  const query = db('orders as o')
    .where('o.store_id', storeId)
    .where('o.created_at', '>=', startDate)
    .where('o.created_at', '<=', endDate);

  if (orderType) {
    query.where('o.order_type', orderType);
  }

  return query
    .select(
      'o.status',
      db.raw('count(o.id)::int as count'),
      db.raw('coalesce(sum(o.total), 0)::float as total_sales')
    )
    .groupBy('o.status');
}

module.exports = {
  getOrdersCountInRange,
  getProductsCount,
  getActiveSlotsCount,
  getServiceablePincodesCount,
  getSalesByDay,
  getItemWiseSalesReport,
  getCategoryWiseSalesReport,
  getPincodeWiseSalesReport,
  getFulfillmentStats,
};
