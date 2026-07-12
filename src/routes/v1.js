'use strict';

// v1 API router — aggregates every feature module's router. Mounted by app.js
// under /api/v1. New feature modules add one `router.use(...)` line here.

const express = require('express');

const healthRoutes = require('../modules/health/health.routes');
const serviceabilityRoutes = require('../modules/serviceability/serviceability.routes');
const catalogRoutes = require('../modules/catalog/catalog.routes');
const authRoutes = require('../modules/auth/auth.routes');
const addressesRoutes = require('../modules/addresses/addresses.routes');
const slotsRoutes = require('../modules/slots/slots.routes');
const cartRoutes = require('../modules/cart/cart.routes');
const ordersRoutes = require('../modules/orders/orders.routes');
const adminRoutes = require('./admin');

const router = express.Router();

router.use('/', healthRoutes);
router.use('/', serviceabilityRoutes);
router.use('/', catalogRoutes);
router.use('/', authRoutes);
router.use('/', addressesRoutes);
router.use('/', slotsRoutes);
router.use('/', cartRoutes);
router.use('/', ordersRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
