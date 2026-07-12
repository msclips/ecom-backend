'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./cart.service');
const { validateCartInput } = require('./cart.validation');

// POST /api/v1/cart/validate
const validateCart = asyncHandler(async (req, res) => {
  const input = validateCartInput(req.body);
  const result = await service.validateCart(input);
  res.json(result);
});

module.exports = { validateCart };
