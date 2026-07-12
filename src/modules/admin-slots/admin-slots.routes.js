'use strict';

// Routing only. Mounted at /admin by src/routes/admin.js (guard applied
// there) — paths here are relative.

const express = require('express');

const controller = require('./admin-slots.controller');

const router = express.Router();

router.get('/slots', controller.list);
router.post('/slots', controller.create);

module.exports = router;
