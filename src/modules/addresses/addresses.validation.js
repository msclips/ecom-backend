'use strict';

const ApiError = require('../../common/ApiError');

const PINCODE_RE = /^\d{6}$/;

function requireString(body, field) {
  const value = body?.[field];
  if (value === undefined || value === null || String(value).trim() === '') {
    throw ApiError.badRequest(`${field} is required`, 'FIELD_REQUIRED');
  }
  return String(value).trim();
}

function optionalString(body, field) {
  const value = body?.[field];
  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }
  return String(value).trim();
}

// Validates address body shape only. Serviceability of the pincode is checked
// in the service (it needs the store-resolver + DB) and returns a 422.
function validateAddress(body) {
  const line1 = requireString(body, 'line1');
  const line2 = optionalString(body, 'line2');
  const city = requireString(body, 'city');
  const pincode = requireString(body, 'pincode');

  if (!PINCODE_RE.test(pincode)) {
    throw ApiError.badRequest('pincode must be exactly 6 digits', 'PINCODE_INVALID');
  }

  let isDefault = false;
  if (body.is_default !== undefined) {
    if (typeof body.is_default !== 'boolean') {
      throw ApiError.badRequest('is_default must be a boolean', 'IS_DEFAULT_INVALID');
    }
    isDefault = body.is_default;
  }

  return { line1, line2, city, pincode, is_default: isDefault };
}

function validateId(value) {
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('address id must be a positive integer', 'ADDRESS_ID_INVALID');
  }
  return Number(value);
}

module.exports = { validateAddress, validateId };
