'use strict';

// FreshCart core data model (Chunk 1.1).
//
// Creates the full schema per CLAUDE.md: stores, serviceable_areas, categories,
// products, store_products, users, addresses, delivery_slots, orders,
// order_items, plus email_verifications and password_resets for auth.
//
// Conventions:
// - Money uses NUMERIC(10,2); quantities NUMERIC(10,3) (produce sold by weight).
// - Every store-owned resource carries store_id (multi-store, store-scoped).
// - Order lines snapshot product name + price so orders never change if a
//   product is later edited or deleted.
// This folds in the trivial 0.2 `categories` table — there is no separate
// categories migration anymore.

/** @param {import('knex').Knex} knex */
exports.up = async function up(knex) {
  // --- stores --------------------------------------------------------------
  await knex.schema.createTable('stores', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.string('slug').notNullable().unique();
    table.boolean('is_active').notNullable().defaultTo(true);
    // Store-level ordering config (CLAUDE.md Part G defaults).
    table.decimal('min_order_value', 10, 2).notNullable().defaultTo(199);
    table.decimal('delivery_fee', 10, 2).notNullable().defaultTo(40);
    table.decimal('free_delivery_over', 10, 2).notNullable().defaultTo(499);
    table.decimal('cod_max_order_value', 10, 2).notNullable().defaultTo(5000);
    table.string('currency', 3).notNullable().defaultTo('INR');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });

  // --- serviceable_areas (pincodes a store delivers to) --------------------
  await knex.schema.createTable('serviceable_areas', (table) => {
    table.increments('id').primary();
    table
      .integer('store_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('stores')
      .onDelete('CASCADE');
    table.string('pincode').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    table.unique(['store_id', 'pincode']);
    table.index('pincode');
  });

  // --- categories (global catalog taxonomy) --------------------------------
  await knex.schema.createTable('categories', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable().unique();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  // --- products (global catalog) -------------------------------------------
  await knex.schema.createTable('products', (table) => {
    table.increments('id').primary();
    table
      .integer('category_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('categories')
      .onDelete('RESTRICT');
    table.string('name').notNullable().unique(); // natural key for idempotent seed
    table.text('description');
    table.string('unit').notNullable().defaultTo('kg'); // kg, dozen, piece, bunch
    table.decimal('step', 10, 3).notNullable().defaultTo(1); // order increment
    table.string('image_url');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    table.index('category_id');
  });

  // --- store_products (per-store price + stock) ----------------------------
  await knex.schema.createTable('store_products', (table) => {
    table.increments('id').primary();
    table
      .integer('store_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('stores')
      .onDelete('CASCADE');
    table
      .integer('product_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('products')
      .onDelete('CASCADE');
    table.decimal('price', 10, 2).notNullable();
    table.decimal('stock_qty', 10, 3).notNullable().defaultTo(0);
    table.boolean('is_available').notNullable().defaultTo(true);
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    // One row per product per store; the unique index also serves lookups on
    // (store_id, product_id).
    table.unique(['store_id', 'product_id']);
  });

  // --- users ---------------------------------------------------------------
  await knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.string('email').notNullable().unique();
    table.string('password_hash').notNullable();
    table.string('phone').notNullable(); // still required for COD contact
    table.boolean('is_verified').notNullable().defaultTo(false);
    table.string('role').notNullable().defaultTo('customer');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  // --- email_verifications -------------------------------------------------
  await knex.schema.createTable('email_verifications', (table) => {
    table.increments('id').primary();
    table
      .integer('user_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table.string('code').notNullable();
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    table.index('user_id');
  });

  // --- password_resets -----------------------------------------------------
  await knex.schema.createTable('password_resets', (table) => {
    table.increments('id').primary();
    table
      .integer('user_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table.string('code').notNullable();
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    table.index('user_id');
  });

  // --- addresses -----------------------------------------------------------
  await knex.schema.createTable('addresses', (table) => {
    table.increments('id').primary();
    table
      .integer('user_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table.string('line1').notNullable();
    table.string('line2');
    table.string('city').notNullable();
    table.string('pincode').notNullable();
    table.boolean('is_default').notNullable().defaultTo(false);
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    table.index('user_id');
  });

  // --- delivery_slots (store-scoped) ---------------------------------------
  await knex.schema.createTable('delivery_slots', (table) => {
    table.increments('id').primary();
    table
      .integer('store_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('stores')
      .onDelete('CASCADE');
    table.date('delivery_date').notNullable();
    table.string('label').notNullable(); // e.g. "Morning 8-11am"
    table.time('start_time').notNullable();
    table.time('end_time').notNullable();
    table.integer('capacity').notNullable().defaultTo(20);
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    // One slot per (store, date, label) — natural key for idempotent seed.
    table.unique(['store_id', 'delivery_date', 'label']);
    table.index('store_id');
  });

  // --- orders --------------------------------------------------------------
  await knex.schema.createTable('orders', (table) => {
    table.increments('id').primary();
    table
      .integer('store_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('stores')
      .onDelete('RESTRICT');
    table
      .integer('user_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');
    table
      .integer('address_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('addresses')
      .onDelete('RESTRICT');
    table
      .integer('delivery_slot_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('delivery_slots')
      .onDelete('RESTRICT');
    table.date('delivery_date').notNullable();
    table.string('status').notNullable().defaultTo('pending');
    table.string('payment_method').notNullable().defaultTo('cod');
    table.decimal('subtotal', 10, 2).notNullable();
    table.decimal('delivery_fee', 10, 2).notNullable().defaultTo(40);
    table.decimal('total', 10, 2).notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    table.index(['store_id', 'status', 'created_at']);
  });

  // --- order_items (snapshot name + price) ---------------------------------
  await knex.schema.createTable('order_items', (table) => {
    table.increments('id').primary();
    table
      .integer('order_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('orders')
      .onDelete('CASCADE');
    // Keep a reference to the product, but the snapshot columns are the source
    // of truth so orders survive product edits/deletion.
    table
      .integer('product_id')
      .unsigned()
      .references('id')
      .inTable('products')
      .onDelete('SET NULL');
    table.string('product_name').notNullable(); // snapshot
    table.decimal('unit_price', 10, 2).notNullable(); // snapshot
    table.decimal('quantity', 10, 3).notNullable();
    table.decimal('line_total', 10, 2).notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    table.index('order_id');
  });
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  // Drop in reverse dependency order (children before parents).
  await knex.schema.dropTableIfExists('order_items');
  await knex.schema.dropTableIfExists('orders');
  await knex.schema.dropTableIfExists('delivery_slots');
  await knex.schema.dropTableIfExists('addresses');
  await knex.schema.dropTableIfExists('password_resets');
  await knex.schema.dropTableIfExists('email_verifications');
  await knex.schema.dropTableIfExists('users');
  await knex.schema.dropTableIfExists('store_products');
  await knex.schema.dropTableIfExists('products');
  await knex.schema.dropTableIfExists('categories');
  await knex.schema.dropTableIfExists('serviceable_areas');
  await knex.schema.dropTableIfExists('stores');
};
