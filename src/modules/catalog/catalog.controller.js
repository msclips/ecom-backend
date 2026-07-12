'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./catalog.service');
const {
  validateStoreId,
  validateProductId,
} = require('./catalog.validation');

// GET /api/v1/categories
const getCategories = asyncHandler(async (req, res) => {
  const categories = await service.getCategories();
  res.json({ categories });
});

// GET /api/v1/products?store_id=&category=&search=&includeOutOfStock=
const listProducts = asyncHandler(async (req, res) => {
  const storeId = validateStoreId(req.query.store_id);
  const products = await service.getProducts({
    storeId,
    category: req.query.category || null,
    search: req.query.search || null,
    includeOutOfStock: req.query.includeOutOfStock === 'true',
  });
  res.json({ store_id: storeId, count: products.length, products });
});

// GET /api/v1/products/:id?store_id=
const getProduct = asyncHandler(async (req, res) => {
  const storeId = validateStoreId(req.query.store_id);
  const id = validateProductId(req.params.id);
  const product = await service.getProduct(id, storeId);
  res.json({ product });
});

module.exports = { getCategories, listProducts, getProduct };
