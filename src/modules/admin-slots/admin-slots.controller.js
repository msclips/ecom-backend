'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./admin-slots.service');
const validation = require('./admin-slots.validation');

// GET /api/v1/admin/slots?store_id=&date=
const list = asyncHandler(async (req, res) => {
  const storeId = validation.validateStoreId(req.query.store_id);
  const date = validation.validateDateFilter(req.query.date);
  const slots = await service.listSlots(storeId, date);
  res.json({ store_id: storeId, count: slots.length, slots });
});

// POST /api/v1/admin/slots
const create = asyncHandler(async (req, res) => {
  const data = validation.validateCreateSlot(req.body);
  const slot = await service.createSlot(data);
  res.status(201).json({ slot });
});

module.exports = { list, create };
