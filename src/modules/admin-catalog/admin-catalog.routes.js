'use strict';

// Routing only. Mounted at /admin by src/routes/admin.js, which applies the
// authenticate + requireAdmin guard once for every admin resource group —
// paths here are relative (no /admin prefix).

const express = require('express');

const controller = require('./admin-catalog.controller');

const router = express.Router();

router.get('/products', controller.listProducts);
router.post('/products', controller.createProduct);
router.put('/products/:id', controller.updateProduct);

router.get('/categories', controller.listCategories);
router.post('/categories', controller.createCategory);

router.put('/store-products/:id', controller.updateStoreProduct);
router.post('/store-products/bulk', controller.bulkUpdateStoreProducts);

module.exports = router;
