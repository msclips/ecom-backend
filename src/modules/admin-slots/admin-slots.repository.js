'use strict';

const db = require('../../db/connection');

// All slots for a store (optionally filtered by date), including full ones —
// admin needs to see everything, unlike the public /slots endpoint which hides
// full slots. booked = non-cancelled orders referencing the slot.
function listForStore(storeId, date) {
  const booked = db('orders')
    .select('delivery_slot_id')
    .count('* as booked')
    .whereNot('status', 'cancelled')
    .groupBy('delivery_slot_id')
    .as('b');

  const query = db('delivery_slots as ds')
    .leftJoin(booked, 'b.delivery_slot_id', 'ds.id')
    .where('ds.store_id', storeId)
    .select(
      'ds.id',
      'ds.delivery_date',
      'ds.label',
      'ds.start_time',
      'ds.end_time',
      'ds.capacity',
      db.raw('COALESCE(b.booked, 0)::int as booked')
    )
    .orderBy(['ds.delivery_date', 'ds.start_time']);

  if (date) query.andWhere('ds.delivery_date', date);

  return query;
}

function insert(data) {
  return db('delivery_slots').insert(data).returning('*').then((r) => r[0]);
}

module.exports = { listForStore, insert };
