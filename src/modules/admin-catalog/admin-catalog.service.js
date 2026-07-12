'use strict';

const db = require('../../db/connection');
const ApiError = require('../../common/ApiError');
const storeResolver = require('../store-resolver/store-resolver.service');
const repository = require('./admin-catalog.repository');

const UNIQUE_VIOLATION = '23505';

function shapeStoreProductRow(row) {
  return {
    store_product_id: row.store_product_id,
    product_id: row.product_id,
    name: row.name,
    category_id: row.category_id,
    category: row.category,
    unit: row.unit,
    step: Number(row.step),
    image_url: row.image_url,
    price: Number(row.price),
    stock_qty: Number(row.stock_qty),
    is_available: row.is_available,
  };
}

function shapeStoreProduct(row) {
  return {
    store_product_id: row.id,
    product_id: row.product_id,
    price: Number(row.price),
    stock_qty: Number(row.stock_qty),
    is_available: row.is_available,
  };
}

async function resolveCategory(exec, { categoryId, categoryName }) {
  if (categoryId) {
    const category = await repository.findCategoryById(exec, categoryId);
    if (!category) {
      throw ApiError.badRequest(`category_id ${categoryId} does not exist`, 'CATEGORY_NOT_FOUND');
    }
    return category;
  }
  const category = await repository.findCategoryByName(exec, categoryName);
  if (!category) {
    throw ApiError.badRequest(`Category "${categoryName}" does not exist`, 'CATEGORY_NOT_FOUND');
  }
  return category;
}

async function getStoreProducts(storeId) {
  const store = await storeResolver.getStoreById(storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }
  const rows = await repository.listStoreProducts(storeId);
  return rows.map(shapeStoreProductRow);
}

function listCategories() {
  return repository.listCategories();
}

async function createCategory({ name }) {
  try {
    return await repository.insertCategory({ name });
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw new ApiError(409, 'CATEGORY_NAME_TAKEN', `Category "${name}" already exists`);
    }
    throw err;
  }
}

// Creates a product AND its store_products row for the given store, in one
// transaction — a product should never exist without at least one store
// carrying it.
async function createProduct(input) {
  const store = await storeResolver.getStoreById(input.storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }

  return db.transaction(async (trx) => {
    const category = await resolveCategory(trx, input);

    let product;
    try {
      product = await repository.insertProduct(trx, {
        category_id: category.id,
        name: input.name,
        unit: input.unit,
        step: input.step,
        image_url: input.image_url,
      });
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        throw new ApiError(409, 'PRODUCT_NAME_TAKEN', `Product "${input.name}" already exists`);
      }
      throw err;
    }

    const storeProduct = await repository.insertStoreProduct(trx, {
      store_id: input.storeId,
      product_id: product.id,
      price: input.price,
      stock_qty: input.stock_qty,
      is_available: input.is_available,
    });

    return shapeStoreProductRow({
      store_product_id: storeProduct.id,
      product_id: product.id,
      name: product.name,
      category_id: category.id,
      category: category.name,
      unit: product.unit,
      step: product.step,
      image_url: product.image_url,
      price: storeProduct.price,
      stock_qty: storeProduct.stock_qty,
      is_available: storeProduct.is_available,
    });
  });
}

async function updateProduct(id, input) {
  return db.transaction(async (trx) => {
    const existing = await repository.findProductById(trx, id);
    if (!existing) {
      throw ApiError.notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }

    const data = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.unit !== undefined) data.unit = input.unit;
    if (input.step !== undefined) data.step = input.step;
    if (input.image_url !== undefined) data.image_url = input.image_url;
    if (input.categoryId || input.categoryName) {
      const category = await resolveCategory(trx, input);
      data.category_id = category.id;
    }

    let updated;
    try {
      updated = await repository.updateProduct(trx, id, data);
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        throw new ApiError(409, 'PRODUCT_NAME_TAKEN', `Product "${data.name}" already exists`);
      }
      throw err;
    }

    return {
      id: updated.id,
      name: updated.name,
      category_id: updated.category_id,
      unit: updated.unit,
      step: Number(updated.step),
      image_url: updated.image_url,
    };
  });
}

// The everyday single price/stock/availability edit.
async function updateStoreProduct(id, data) {
  const existing = await repository.findStoreProductById(db, id);
  if (!existing) {
    throw ApiError.notFound('store_product not found', 'STORE_PRODUCT_NOT_FOUND');
  }
  const updated = await repository.updateStoreProduct(db, id, data);
  return shapeStoreProduct(updated);
}

// Bulk "morning price update" — apply every update in ONE transaction. If any
// store_product_id is missing (or anything else fails), NOTHING is applied.
async function bulkUpdateStoreProducts(updates) {
  return db.transaction(async (trx) => {
    const ids = updates.map((u) => u.store_product_id);
    const locked = await repository.lockStoreProductsByIds(trx, ids);
    const lockedIds = new Set(locked.map((r) => r.id));

    const missing = ids.filter((id) => !lockedIds.has(id));
    if (missing.length > 0) {
      throw ApiError.notFound(
        `store_product id(s) not found: ${missing.join(', ')}`,
        'STORE_PRODUCT_NOT_FOUND'
      );
    }

    const results = [];
    for (const update of updates) {
      const { store_product_id: storeProductId, ...fields } = update;
      const updated = await repository.updateStoreProduct(trx, storeProductId, fields);
      results.push(shapeStoreProduct(updated));
    }
    return results;
  });
}

module.exports = {
  getStoreProducts,
  listCategories,
  createCategory,
  createProduct,
  updateProduct,
  updateStoreProduct,
  bulkUpdateStoreProducts,
};
