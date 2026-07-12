'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./addresses.service');
const validation = require('./addresses.validation');

// All handlers are behind the auth middleware, so req.user is always set.

// GET /api/v1/addresses
const list = asyncHandler(async (req, res) => {
  const addresses = await service.list(req.user.id);
  res.json({ addresses });
});

// POST /api/v1/addresses
const create = asyncHandler(async (req, res) => {
  const data = validation.validateAddress(req.body);
  const address = await service.create(req.user.id, data);
  res.status(201).json({ address });
});

// PUT /api/v1/addresses/:id
const update = asyncHandler(async (req, res) => {
  const id = validation.validateId(req.params.id);
  const data = validation.validateAddress(req.body);
  const address = await service.update(req.user.id, id, data);
  res.json({ address });
});

// DELETE /api/v1/addresses/:id
const remove = asyncHandler(async (req, res) => {
  const id = validation.validateId(req.params.id);
  await service.remove(req.user.id, id);
  res.json({ deleted: true });
});

module.exports = { list, create, update, remove };
