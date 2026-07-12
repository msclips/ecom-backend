'use strict';

// Routing only. Mounted at /admin by src/routes/admin.js (guard applied
// there) — paths here are relative.

const express = require('express');

const controller = require('./admin-serviceable-areas.controller');

const router = express.Router();

router.get('/serviceable-areas', controller.list);
router.post('/serviceable-areas', controller.create);
router.delete('/serviceable-areas/:id', controller.remove);

module.exports = router;
