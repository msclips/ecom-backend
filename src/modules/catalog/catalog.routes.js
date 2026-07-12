'use strict';

// Routing only — delegate to the controller.

const express = require('express');

const controller = require('./catalog.controller');

const router = express.Router();

router.get('/categories', controller.getCategories);
router.get('/products', controller.listProducts);
router.get('/products/:id', controller.getProduct);

module.exports = router;
