'use strict';

const ApiError = require('../../common/ApiError');

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/; // HH:MM, 24h
const DEFAULT_CAPACITY = 20; // Part G default

function validateStoreId(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('store_id is required', 'STORE_ID_REQUIRED');
  }
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('store_id must be a positive integer', 'STORE_ID_INVALID');
  }
  return Number(value);
}

function validateDateFilter(value) {
  if (value === undefined || value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    throw ApiError.badRequest('date must be in YYYY-MM-DD format', 'DATE_INVALID');
  }
  return value;
}

function requireDate(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw ApiError.badRequest(`${field} must be in YYYY-MM-DD format`, 'DATE_INVALID');
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw ApiError.badRequest(`${field} is not a valid calendar date`, 'DATE_INVALID');
  }
  return value;
}

function requireString(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw ApiError.badRequest(`${field} is required`, 'FIELD_REQUIRED');
  }
  return value.trim();
}

function requireTime(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || !TIME_RE.test(value)) {
    throw ApiError.badRequest(`${field} must be in HH:MM 24-hour format`, 'TIME_INVALID');
  }
  return value;
}

function validateCreateSlot(body) {
  const storeId = validateStoreId(body?.store_id);
  const delivery_date = requireDate(body, 'delivery_date');
  const label = requireString(body, 'label');
  const start_time = requireTime(body, 'start_time');
  const end_time = requireTime(body, 'end_time');

  if (end_time <= start_time) {
    throw ApiError.badRequest('end_time must be after start_time', 'TIME_RANGE_INVALID');
  }

  let capacity = DEFAULT_CAPACITY;
  if (body.capacity !== undefined) {
    const n = Number(body.capacity);
    if (!Number.isInteger(n) || n <= 0) {
      throw ApiError.badRequest('capacity must be a positive integer', 'CAPACITY_INVALID');
    }
    capacity = n;
  }

  return { storeId, delivery_date, label, start_time, end_time, capacity };
}

module.exports = { validateStoreId, validateDateFilter, validateCreateSlot };
