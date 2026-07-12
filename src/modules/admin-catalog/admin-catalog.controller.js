'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./admin-catalog.service');
const validation = require('./admin-catalog.validation');

// All handlers are behind authenticate + requireAdmin (see routes).

// GET /api/v1/admin/products?store_id=
const listProducts = asyncHandler(async (req, res) => {
  const storeId = validation.validateStoreId(req.query.store_id);
  const products = await service.getStoreProducts(storeId);
  res.json({ store_id: storeId, count: products.length, products });
});

// POST /api/v1/admin/products
const createProduct = asyncHandler(async (req, res) => {
  const data = validation.validateCreateProduct(req.body);
  const product = await service.createProduct(data);
  res.status(201).json({ product });
});

// PUT /api/v1/admin/products/:id
const updateProduct = asyncHandler(async (req, res) => {
  const id = validation.validateId(req.params.id, 'product id');
  const data = validation.validateUpdateProduct(req.body);
  const product = await service.updateProduct(id, data);
  res.json({ product });
});

// GET /api/v1/admin/categories
const listCategories = asyncHandler(async (req, res) => {
  const categories = await service.listCategories();
  res.json({ categories });
});

// POST /api/v1/admin/categories
const createCategory = asyncHandler(async (req, res) => {
  const data = validation.validateCreateCategory(req.body);
  const category = await service.createCategory(data);
  res.status(201).json({ category });
});

// PUT /api/v1/admin/store-products/:id
const updateStoreProduct = asyncHandler(async (req, res) => {
  const id = validation.validateId(req.params.id, 'store_product id');
  const data = validation.validateStoreProductUpdate(req.body);
  const storeProduct = await service.updateStoreProduct(id, data);
  res.json({ store_product: storeProduct });
});

// POST /api/v1/admin/store-products/bulk
const bulkUpdateStoreProducts = asyncHandler(async (req, res) => {
  const updates = validation.validateBulkUpdate(req.body);
  const storeProducts = await service.bulkUpdateStoreProducts(updates);
  res.json({ count: storeProducts.length, store_products: storeProducts });
});

module.exports = {
  listProducts,
  createProduct,
  updateProduct,
  listCategories,
  createCategory,
  updateStoreProduct,
  bulkUpdateStoreProducts,
};
