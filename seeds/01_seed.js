'use strict';

const bcrypt = require('bcrypt');

// Master seed for FreshCart (Chunk 1.2) — fully idempotent.
//
// Every insert upserts on a natural key (store slug, category/product name,
// user email, store+product, store+pincode, store+date+label), so re-running
// the seed updates rows in place and never creates duplicates.
//
// Admin credentials are overridable via env; defaults are printed on run.

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@freshcart.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

const STORE = {
  name: 'FreshCart Ahmedabad',
  slug: 'freshcart-ahmedabad',
  min_order_value: 199,
  delivery_fee: 40,
  free_delivery_over: 499,
  cod_max_order_value: 5000,
  currency: 'INR',
  is_active: true,
};

const CATEGORIES = ['Fruits', 'Vegetables', 'Herbs', 'Leafy Greens'];

// [name, category, unit, step, price (INR), stock_qty]
const PRODUCTS = [
  // Vegetables
  ['Tomato', 'Vegetables', 'kg', 0.25, 30, 120],
  ['Onion', 'Vegetables', 'kg', 0.5, 35, 200],
  ['Potato', 'Vegetables', 'kg', 0.5, 28, 200],
  ['Cauliflower', 'Vegetables', 'piece', 1, 25, 80],
  ['Brinjal', 'Vegetables', 'kg', 0.25, 40, 60],
  ['Lady Finger', 'Vegetables', 'kg', 0.25, 45, 70],
  ['Green Capsicum', 'Vegetables', 'kg', 0.25, 60, 50],
  ['Carrot', 'Vegetables', 'kg', 0.25, 50, 90],
  ['Cucumber', 'Vegetables', 'kg', 0.25, 30, 100],
  ['Green Peas', 'Vegetables', 'kg', 0.25, 80, 40],
  // Fruits
  ['Banana', 'Fruits', 'dozen', 1, 60, 100],
  ['Shimla Apple', 'Fruits', 'kg', 0.5, 150, 80],
  ['Kesar Mango', 'Fruits', 'kg', 0.5, 120, 60],
  ['Pomegranate', 'Fruits', 'kg', 0.5, 180, 50],
  ['Papaya', 'Fruits', 'piece', 1, 40, 70],
  ['Watermelon', 'Fruits', 'piece', 1, 70, 40],
  ['Orange', 'Fruits', 'kg', 0.5, 90, 90],
  ['Grapes', 'Fruits', 'kg', 0.25, 80, 60],
  // Herbs
  ['Coriander', 'Herbs', 'bunch', 1, 15, 150],
  ['Mint', 'Herbs', 'bunch', 1, 15, 120],
  ['Curry Leaves', 'Herbs', 'bunch', 1, 10, 100],
  // Leafy Greens
  ['Spinach', 'Leafy Greens', 'bunch', 1, 20, 110],
  ['Fenugreek (Methi)', 'Leafy Greens', 'bunch', 1, 20, 90],
];

// A few real Ahmedabad pincodes (placeholders for serviceable areas).
const PINCODES = ['380006', '380015', '380054', '380058', '380059'];

const SLOTS = [
  { label: 'Morning 8-11am', start_time: '08:00', end_time: '11:00' },
  { label: 'Evening 4-7pm', start_time: '16:00', end_time: '19:00' },
];

// Local YYYY-MM-DD (avoid UTC rollover so "today" matches the machine's day).
function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** @param {import('knex').Knex} knex */
exports.seed = async function seed(knex) {
  await knex.transaction(async (trx) => {
    // --- store -------------------------------------------------------------
    await trx('stores').insert(STORE).onConflict('slug').merge();
    const store = await trx('stores').where('slug', STORE.slug).first();

    // --- categories --------------------------------------------------------
    await trx('categories')
      .insert(CATEGORIES.map((name) => ({ name })))
      .onConflict('name')
      .merge();
    const categories = await trx('categories').select('id', 'name');
    const categoryId = Object.fromEntries(categories.map((c) => [c.name, c.id]));

    // --- products ----------------------------------------------------------
    const productRows = PRODUCTS.map(([name, category, unit, step]) => ({
      name,
      category_id: categoryId[category],
      unit,
      step,
      image_url: `https://placehold.co/400x400?text=${encodeURIComponent(name)}`,
    }));
    await trx('products').insert(productRows).onConflict('name').merge();
    const products = await trx('products').select('id', 'name');
    const productId = Object.fromEntries(products.map((p) => [p.name, p.id]));

    // --- store_products (price + stock per store) --------------------------
    const storeProductRows = PRODUCTS.map(([name, , , , price, stock]) => ({
      store_id: store.id,
      product_id: productId[name],
      price,
      stock_qty: stock,
    }));
    await trx('store_products')
      .insert(storeProductRows)
      .onConflict(['store_id', 'product_id'])
      .merge();

    // --- serviceable_areas -------------------------------------------------
    await trx('serviceable_areas')
      .insert(PINCODES.map((pincode) => ({ store_id: store.id, pincode })))
      .onConflict(['store_id', 'pincode'])
      .merge();

    // --- delivery_slots for today + tomorrow -------------------------------
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const slotRows = [];
    for (const date of [ymd(today), ymd(tomorrow)]) {
      for (const slot of SLOTS) {
        slotRows.push({
          store_id: store.id,
          delivery_date: date,
          label: slot.label,
          start_time: slot.start_time,
          end_time: slot.end_time,
          capacity: 20,
        });
      }
    }
    await trx('delivery_slots')
      .insert(slotRows)
      .onConflict(['store_id', 'delivery_date', 'label'])
      .merge();

    // --- admin user --------------------------------------------------------
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await trx('users')
      .insert({
        name: 'FreshCart Admin',
        email: ADMIN_EMAIL,
        password_hash: passwordHash,
        phone: '+919000000000',
        role: 'admin',
        is_verified: true,
      })
      .onConflict('email')
      .merge();
  });

  // eslint-disable-next-line no-console
  console.log(
    `Seed complete. Admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD} ` +
      '(override with SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD).'
  );
};
