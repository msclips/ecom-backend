exports.up = function(knex) {
  return knex.schema.alterTable('orders', (table) => {
    table.integer('order_type').notNullable().defaultTo(1);
  });
};

exports.down = function(knex) {
  return knex.schema.alterTable('orders', (table) => {
    table.dropColumn('order_type');
  });
};
