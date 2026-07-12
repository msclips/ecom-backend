'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./admin-serviceable-areas.service');
const validation = require('./admin-serviceable-areas.validation');

// GET /api/v1/admin/serviceable-areas?store_id=
const list = asyncHandler(async (req, res) => {
  const storeId = validation.validateStoreId(req.query.store_id);
  const areas = await service.list(storeId);
  res.json({ store_id: storeId, count: areas.length, serviceable_areas: areas });
});

// POST /api/v1/admin/serviceable-areas
const create = asyncHandler(async (req, res) => {
  const data = validation.validateCreate(req.body);
  const area = await service.create(data);
  res.status(201).json({ serviceable_area: area });
});

// DELETE /api/v1/admin/serviceable-areas/:id
const remove = asyncHandler(async (req, res) => {
  const id = validation.validateId(req.params.id);
  await service.remove(id);
  res.json({ deleted: true });
});

module.exports = { list, create, remove };
