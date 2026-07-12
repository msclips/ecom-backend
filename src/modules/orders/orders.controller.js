'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./orders.service');
const { validatePlaceOrder, validateOrderId } = require('./orders.validation');

// All handlers are behind the auth middleware, so req.user is always set.

// POST /api/v1/orders
const place = asyncHandler(async (req, res) => {
  const data = validatePlaceOrder(req.body);
  const order = await service.placeOrder(req.user.id, data);
  res.status(201).json({ order });
});

// GET /api/v1/orders
const list = asyncHandler(async (req, res) => {
  const orders = await service.listOrders(req.user.id);
  res.json({ count: orders.length, orders });
});

// GET /api/v1/orders/:id
const getOne = asyncHandler(async (req, res) => {
  const id = validateOrderId(req.params.id);
  const order = await service.getOrder(req.user.id, id);
  res.json({ order });
});

// POST /api/v1/orders/:id/cancel
const cancel = asyncHandler(async (req, res) => {
  const id = validateOrderId(req.params.id);
  const order = await service.cancelOrder(req.user.id, id);
  res.json({ order });
});

// POST /api/v1/orders/:id/reorder
const reorder = asyncHandler(async (req, res) => {
  const id = validateOrderId(req.params.id);
  const cart = await service.reorder(req.user.id, id);
  res.json({ cart });
});

module.exports = { place, list, getOne, cancel, reorder };
