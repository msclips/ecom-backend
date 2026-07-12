'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./slots.service');
const { validateStoreId, validateDate } = require('./slots.validation');

// GET /api/v1/slots?store_id=&date=
const listSlots = asyncHandler(async (req, res) => {
  const storeId = validateStoreId(req.query.store_id);
  const date = validateDate(req.query.date);
  const slots = await service.getAvailableSlots(storeId, date);
  res.json({ store_id: storeId, date, count: slots.length, slots });
});

module.exports = { listSlots };
