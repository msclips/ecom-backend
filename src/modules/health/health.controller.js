'use strict';

const db = require('../../db/connection');

// GET /api/v1/health
//
// Runs a trivial `SELECT 1` so the probe confirms the database is actually
// reachable, not just that the HTTP server is up. Returns 503 when the DB is
// unreachable so orchestrators can treat the instance as not-ready.
async function getHealth(req, res) {
  try {
    await db.raw('SELECT 1');
    res.json({ status: 'ok', db: 'up' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Health check DB query failed:', err.message);
    res.status(503).json({ status: 'error', db: 'down' });
  }
}

module.exports = { getHealth };
