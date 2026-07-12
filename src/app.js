'use strict';

// Builds and exports the configured Express application. Deliberately does NOT
// call listen() — server.js owns that. Keeping app construction separate makes
// the app importable in tests without binding a port.

// Load environment variables from .env before anything else.
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const config = require('./config');
const v1Router = require('./routes/v1');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Allow the frontend dev server's origin (JWT travels via Authorization
// header, not cookies, so no credentials flag is needed). In development,
// accept any localhost/127.0.0.1 port — Vite bumps its port whenever 5173 is
// taken, which would otherwise break CORS on every restart. Production stays
// locked to the single configured origin.
const DEV_LOCALHOST_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/;
app.use(
  cors({
    origin:
      config.env === 'development'
        ? (origin, callback) => {
            if (!origin || DEV_LOCALHOST_ORIGIN.test(origin)) return callback(null, true);
            callback(new Error('Not allowed by CORS'));
          }
        : config.corsOrigin,
  })
);

// Parse JSON request bodies.
app.use(express.json());

// API is versioned under /api/v1.
app.use('/api/v1', v1Router);

// Unknown routes -> 404, then the central error handler (must be last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;
