'use strict';

const db = require('../../db/connection');

// Slots for a store/date with how many orders are already booked into each.
// Booked = non-cancelled orders referencing the slot.
function listForStoreDate(storeId, date) {
  const booked = db('orders')
    .select('delivery_slot_id')
    .count('* as booked')
    .whereNot('status', 'cancelled')
    .groupBy('delivery_slot_id')
    .as('b');

  return db('delivery_slots as ds')
    .leftJoin(booked, 'b.delivery_slot_id', 'ds.id')
    .where('ds.store_id', storeId)
    .andWhere('ds.delivery_date', date)
    .select(
      'ds.id',
      'ds.label',
      'ds.start_time',
      'ds.end_time',
      'ds.capacity',
      db.raw('COALESCE(b.booked, 0)::int as booked')
    )
    .orderBy('ds.start_time');
}

module.exports = { listForStoreDate };
