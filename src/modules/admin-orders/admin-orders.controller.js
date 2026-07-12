'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./admin-orders.service');
const validation = require('./admin-orders.validation');

// GET /api/v1/admin/orders?store_id=&status=&date=
const list = asyncHandler(async (req, res) => {
  const storeId = validation.validateStoreId(req.query.store_id);
  const status = validation.validateStatusFilter(req.query.status);
  const date = validation.validateDateFilter(req.query.date);
  const orders = await service.listOrders({ storeId, status, date });
  res.json({ count: orders.length, orders });
});

// GET /api/v1/admin/orders/:id
const getOne = asyncHandler(async (req, res) => {
  const id = validation.validateOrderId(req.params.id);
  const order = await service.getOrder(id);
  res.json({ order });
});

// PUT /api/v1/admin/orders/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const id = validation.validateOrderId(req.params.id);
  const status = validation.validateStatusUpdate(req.body);
  const order = await service.updateStatus(id, status);
  res.json({ order });
});

// GET /api/v1/admin/orders/customers
const listCustomers = asyncHandler(async (req, res) => {
  const customers = await service.listCustomers();
  res.json({ count: customers.length, customers });
});

// GET /api/v1/admin/orders/customers/:userId/addresses
const listCustomerAddresses = asyncHandler(async (req, res) => {
  const userId = validation.validatePositiveInt(req.params.userId, 'userId', 'USER_ID');
  const addresses = await service.listCustomerAddresses(userId);
  res.json({ count: addresses.length, addresses });
});

// POST /api/v1/admin/orders
const createOrder = asyncHandler(async (req, res) => {
  const data = validation.validateCreateOrder(req.body);
  const order = await service.createOrder(req.user.id, data);
  res.status(201).json({ order });
});

module.exports = {
  list,
  getOne,
  updateStatus,
  listCustomers,
  listCustomerAddresses,
  createOrder,
};
