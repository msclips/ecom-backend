'use strict';

// Chunk 2.6 — fields needed for COD order placement.
// - orders.cod_note: optional free-text note from the customer for COD delivery.
// - order_items.unit: snapshot of the measure unit (kg/dozen/bunch...) at order
//   time, so an order line is fully self-describing even if the product changes.

/** @param {import('knex').Knex} knex */
exports.up = async function up(knex) {
  await knex.schema.alterTable('orders', (table) => {
    table.text('cod_note');
  });
  await knex.schema.alterTable('order_items', (table) => {
    table.string('unit').notNullable().defaultTo('');
  });
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  await knex.schema.alterTable('order_items', (table) => {
    table.dropColumn('unit');
  });
  await knex.schema.alterTable('orders', (table) => {
    table.dropColumn('cod_note');
  });
};
