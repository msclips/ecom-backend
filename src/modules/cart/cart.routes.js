'use strict';

// Routing only. Cart validation is stateless and safe to call without auth
// (it reads nothing user-scoped); it stays public for a snappy pre-checkout UX.

const express = require('express');

const { validateCart } = require('./cart.controller');

const router = express.Router();

router.post('/cart/validate', validateCart);

module.exports = router;
