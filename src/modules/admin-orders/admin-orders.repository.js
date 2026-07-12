'use strict';

const db = require('../../db/connection');

// Admin order reads join the customer's name + phone — the operator calls the
// customer, so phone must always be present in these responses.
const SELECT_COLUMNS = ['o.*', 'u.name as customer_name', 'u.phone as customer_phone'];

function baseQuery() {
  return db('orders as o').join('users as u', 'u.id', 'o.user_id');
}

function listOrdersForStore({ storeId, status, date }) {
  const query = baseQuery()
    .where('o.store_id', storeId)
    .select(SELECT_COLUMNS)
    .orderBy('o.created_at', 'desc');

  if (status) query.andWhere('o.status', status);
  if (date) query.andWhere('o.delivery_date', date);

  return query;
}

// Not scoped to a user or even a store — any admin can look up any order by id.
function findOrderById(exec, id) {
  return exec('orders as o')
    .join('users as u', 'u.id', 'o.user_id')
    .where('o.id', id)
    .select(SELECT_COLUMNS)
    .first();
}

function listCustomers() {
  return db('users')
    .where('role', 'customer')
    .select('id', 'name', 'phone', 'email')
    .orderBy('name', 'asc');
}

function listCustomerAddresses(userId) {
  return db('addresses')
    .where('user_id', userId)
    .select('id', 'line1', 'line2', 'pincode', 'city')
    .orderBy('id', 'asc');
}

module.exports = {
  listOrdersForStore,
  findOrderById,
  listCustomers,
  listCustomerAddresses,
};
