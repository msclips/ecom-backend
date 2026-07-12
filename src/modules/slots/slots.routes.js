'use strict';

// Routing only. Slots are public browsing info (like the catalog), so no auth.

const express = require('express');

const { listSlots } = require('./slots.controller');

const router = express.Router();

router.get('/slots', listSlots);

module.exports = router;
