'use strict';

const asyncHandler = require('../../common/asyncHandler');
const { validatePincode } = require('./serviceability.validation');
const storeResolver = require('../store-resolver/store-resolver.service');

// GET /api/v1/serviceability?pincode=
// Returns whether we deliver to a pincode and, if so, the serving store's
// config. Controller only parses/validates and shapes the response.
const getServiceability = asyncHandler(async (req, res) => {
  const pincode = validatePincode(req.query.pincode);
  const store = await storeResolver.getStoreForPincode(pincode);
  res.json({ serviceable: Boolean(store), store: store || null });
});

module.exports = { getServiceability };
