'use strict';

// Routing only. Every address route requires a valid JWT (req.user), and each
// operation is scoped to that user inside the service.

const express = require('express');

const authenticate = require('../../middlewares/auth');
const controller = require('./addresses.controller');

const router = express.Router();

router.use('/addresses', authenticate);

router.get('/addresses', controller.list);
router.post('/addresses', controller.create);
router.put('/addresses/:id', controller.update);
router.delete('/addresses/:id', controller.remove);

module.exports = router;
