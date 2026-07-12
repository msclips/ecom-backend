'use strict';

// Routing only. Every order route requires a valid JWT (req.user); operations
// are scoped to that user in the service.

const express = require('express');

const authenticate = require('../../middlewares/auth');
const controller = require('./orders.controller');

const router = express.Router();

router.use('/orders', authenticate);

router.post('/orders', controller.place);
router.get('/orders', controller.list);
router.get('/orders/:id', controller.getOne);
router.post('/orders/:id/cancel', controller.cancel);
router.post('/orders/:id/reorder', controller.reorder);

module.exports = router;
