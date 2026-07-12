'use strict';

// Routing only for the health feature. No business logic here — delegate to
// the controller.

const express = require('express');

const { getHealth } = require('./health.controller');

const router = express.Router();

router.get('/health', getHealth);

module.exports = router;
