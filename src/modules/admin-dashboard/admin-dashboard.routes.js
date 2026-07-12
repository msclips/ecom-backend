'use strict';

const express = require('express');
const controller = require('./admin-dashboard.controller');

const router = express.Router();

router.get('/dashboard/stats', controller.getDashboardStats);

module.exports = router;
