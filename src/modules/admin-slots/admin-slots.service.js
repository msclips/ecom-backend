'use strict';

const ApiError = require('../../common/ApiError');
const storeResolver = require('../store-resolver/store-resolver.service');
const repository = require('./admin-slots.repository');

const UNIQUE_VIOLATION = '23505';

// pg hands a `date` column back as a Date at local midnight; serialize it as a
// bare YYYY-MM-DD to match the orders module, not a full ISO timestamp.
function fmtDate(value) {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return value;
}

function shapeSlot(row) {
  const remaining = row.capacity - row.booked;
  return {
    id: row.id,
    delivery_date: fmtDate(row.delivery_date),
    label: row.label,
    start_time: row.start_time,
    end_time: row.end_time,
    capacity: row.capacity,
    booked: row.booked,
    remaining,
  };
}

// Unlike the public /slots endpoint, admins see EVERY slot (including full
// ones) so they can manage capacity.
async function listSlots(storeId, date) {
  const store = await storeResolver.getStoreById(storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }
  const rows = await repository.listForStore(storeId, date);
  return rows.map(shapeSlot);
}

async function createSlot(input) {
  const store = await storeResolver.getStoreById(input.storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }

  try {
    const row = await repository.insert({
      store_id: input.storeId,
      delivery_date: input.delivery_date,
      label: input.label,
      start_time: input.start_time,
      end_time: input.end_time,
      capacity: input.capacity,
    });
    return shapeSlot({ ...row, booked: 0 });
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw new ApiError(
        409,
        'SLOT_ALREADY_EXISTS',
        `A slot "${input.label}" already exists for ${input.delivery_date}`
      );
    }
    throw err;
  }
}

module.exports = { listSlots, createSlot };
