'use strict';

// Admin API aggregator. Mounted at /admin by v1.js. Applies the JWT auth +
// requireAdmin guard exactly ONCE for every admin resource group, then mounts
// each group's router (relative paths, no /admin prefix of their own).

const express = require('express');

const authenticate = require('../middlewares/auth');
const requireAdmin = require('../middlewares/requireAdmin');

const adminCatalogRoutes = require('../modules/admin-catalog/admin-catalog.routes');
const adminOrdersRoutes = require('../modules/admin-orders/admin-orders.routes');
const adminSlotsRoutes = require('../modules/admin-slots/admin-slots.routes');
const adminServiceableAreasRoutes = require('../modules/admin-serviceable-areas/admin-serviceable-areas.routes');
const adminDashboardRoutes = require('../modules/admin-dashboard/admin-dashboard.routes');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.use('/', adminCatalogRoutes);
router.use('/', adminOrdersRoutes);
router.use('/', adminSlotsRoutes);
router.use('/', adminServiceableAreasRoutes);
router.use('/', adminDashboardRoutes);

module.exports = router;
