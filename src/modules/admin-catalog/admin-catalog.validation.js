'use strict';

const ApiError = require('../../common/ApiError');

function requireString(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw ApiError.badRequest(`${field} is required`, 'FIELD_REQUIRED');
  }
  return value.trim();
}

function optionalString(body, field) {
  const value = body?.[field];
  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }
  return String(value).trim();
}

function requirePositiveNumber(body, field) {
  const value = Number(body?.[field]);
  if (!Number.isFinite(value) || value <= 0) {
    throw ApiError.badRequest(`${field} must be a positive number`, 'FIELD_INVALID');
  }
  return value;
}

function optionalPositiveNumber(body, field) {
  const value = body?.[field];
  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw ApiError.badRequest(`${field} must be a positive number`, 'FIELD_INVALID');
  }
  return num;
}

function requireNonNegativeNumber(body, field) {
  const value = Number(body?.[field]);
  if (!Number.isFinite(value) || value < 0) {
    throw ApiError.badRequest(`${field} must be a non-negative number`, 'FIELD_INVALID');
  }
  return value;
}

function validateBoolean(body, field) {
  const value = body?.[field];
  if (typeof value !== 'boolean') {
    throw ApiError.badRequest(`${field} must be a boolean`, 'FIELD_INVALID');
  }
  return value;
}

function validateStoreId(value) {
  if (value === undefined || value === '') {
    throw ApiError.badRequest('store_id is required', 'STORE_ID_REQUIRED');
  }
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest('store_id must be a positive integer', 'STORE_ID_INVALID');
  }
  return Number(value);
}

function validateId(value, field = 'id') {
  if (!/^\d+$/.test(String(value))) {
    throw ApiError.badRequest(`${field} must be a positive integer`, 'ID_INVALID');
  }
  return Number(value);
}

// Exactly one of category_id (int) or category (name string) is required;
// resolving the name to a row happens in the service (needs the DB).
function validateCategoryRef(body) {
  const hasId = body?.category_id !== undefined && body.category_id !== null && body.category_id !== '';
  const hasName = typeof body?.category === 'string' && body.category.trim() !== '';

  if (!hasId && !hasName) {
    throw ApiError.badRequest('category_id or category (name) is required', 'CATEGORY_REQUIRED');
  }
  if (hasId) {
    if (!/^\d+$/.test(String(body.category_id))) {
      throw ApiError.badRequest('category_id must be a positive integer', 'CATEGORY_ID_INVALID');
    }
    return { categoryId: Number(body.category_id), categoryName: null };
  }
  return { categoryId: null, categoryName: body.category.trim() };
}

function validateCreateProduct(body) {
  const name = requireString(body, 'name');
  const { categoryId, categoryName } = validateCategoryRef(body);
  const unit = requireString(body, 'unit');
  const step = requirePositiveNumber(body, 'step');
  const image_url = optionalString(body, 'image_url');
  const storeId = validateStoreId(body?.store_id);
  const price = requirePositiveNumber(body, 'price');
  const stock_qty = requireNonNegativeNumber(body, 'stock_qty');
  const is_available = body?.is_available === undefined ? true : validateBoolean(body, 'is_available');
  const min_qty = optionalPositiveNumber(body, 'min_qty');

  return {
    name,
    categoryId,
    categoryName,
    unit,
    step,
    image_url,
    storeId,
    price,
    stock_qty,
    is_available,
    min_qty,
  };
}

function validateUpdateProduct(body) {
  const data = {};
  if (body?.name !== undefined) data.name = requireString(body, 'name');
  if (body?.category_id !== undefined || body?.category !== undefined) {
    const { categoryId, categoryName } = validateCategoryRef(body);
    data.categoryId = categoryId;
    data.categoryName = categoryName;
  }
  if (body?.unit !== undefined) data.unit = requireString(body, 'unit');
  if (body?.step !== undefined) data.step = requirePositiveNumber(body, 'step');
  if (body?.image_url !== undefined) data.image_url = optionalString(body, 'image_url');
  if (body?.min_qty !== undefined) data.min_qty = optionalPositiveNumber(body, 'min_qty');

  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest('At least one field must be provided', 'NO_FIELDS');
  }
  return data;
}

function validateCreateCategory(body) {
  return { name: requireString(body, 'name') };
}

function validateStoreProductUpdate(body) {
  const data = {};
  if (body?.price !== undefined) data.price = requirePositiveNumber(body, 'price');
  if (body?.stock_qty !== undefined) data.stock_qty = requireNonNegativeNumber(body, 'stock_qty');
  if (body?.is_available !== undefined) data.is_available = validateBoolean(body, 'is_available');
  if (body?.min_qty !== undefined) data.min_qty = optionalPositiveNumber(body, 'min_qty');

  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest(
      'At least one of price, stock_qty, is_available, min_qty is required',
      'NO_FIELDS'
    );
  }
  return data;
}

function validateBulkUpdate(body) {
  if (!Array.isArray(body?.updates) || body.updates.length === 0) {
    throw ApiError.badRequest('updates must be a non-empty array', 'UPDATES_INVALID');
  }

  return body.updates.map((item, index) => {
    const storeProductId = validateId(
      item?.store_product_id,
      `updates[${index}].store_product_id`
    );
    const data = { store_product_id: storeProductId };
    if (item.price !== undefined) data.price = requirePositiveNumber(item, 'price');
    if (item.stock_qty !== undefined) data.stock_qty = requireNonNegativeNumber(item, 'stock_qty');
    if (item.is_available !== undefined) {
      data.is_available = validateBoolean(item, 'is_available');
    }
    if (item.min_qty !== undefined) {
      data.min_qty = optionalPositiveNumber(item, 'min_qty');
    }
    if (Object.keys(data).length === 1) {
      throw ApiError.badRequest(
        `updates[${index}] must include price, stock_qty, is_available, or min_qty`,
        'NO_FIELDS'
      );
    }
    return data;
  });
}

module.exports = {
  validateStoreId,
  validateId,
  validateCreateProduct,
  validateUpdateProduct,
  validateCreateCategory,
  validateStoreProductUpdate,
  validateBulkUpdate,
};
