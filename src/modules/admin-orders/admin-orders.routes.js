'use strict';

// Routing only. Mounted at /admin by src/routes/admin.js (guard applied
// there) — paths here are relative.

const express = require('express');

const controller = require('./admin-orders.controller');

const router = express.Router();

router.get('/orders', controller.list);
router.get('/orders/customers', controller.listCustomers);
router.get('/orders/customers/:userId/addresses', controller.listCustomerAddresses);
router.post('/orders', controller.createOrder);
router.get('/orders/:id', controller.getOne);
router.put('/orders/:id/status', controller.updateStatus);

module.exports = router;
