'use strict';

const ApiError = require('../../common/ApiError');

// Indian pincodes are 6 digits. Reject anything else (missing, non-numeric,
// wrong length) with a 400.
function validatePincode(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('pincode is required', 'PINCODE_REQUIRED');
  }
  if (!/^\d{6}$/.test(String(value))) {
    throw ApiError.badRequest(
      'pincode must be exactly 6 digits',
      'PINCODE_INVALID'
    );
  }
  return String(value);
}

module.exports = { validatePincode };
