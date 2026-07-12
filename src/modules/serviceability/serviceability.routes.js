'use strict';

// Routing only — delegate to the controller.

const express = require('express');

const { getServiceability } = require('./serviceability.controller');

const router = express.Router();

router.get('/serviceability', getServiceability);

module.exports = router;
