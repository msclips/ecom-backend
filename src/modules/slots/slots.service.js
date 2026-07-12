'use strict';

const repository = require('./slots.repository');

function shapeSlot(row) {
  const remaining = row.capacity - row.booked;
  return {
    id: row.id,
    label: row.label,
    start_time: row.start_time,
    end_time: row.end_time,
    capacity: row.capacity,
    booked: row.booked,
    remaining,
  };
}

// Returns only slots that still have room (remaining > 0).
async function getAvailableSlots(storeId, date) {
  const rows = await repository.listForStoreDate(storeId, date);
  return rows.map(shapeSlot).filter((slot) => slot.remaining > 0);
}

module.exports = { getAvailableSlots };
