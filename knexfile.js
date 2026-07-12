'use strict';

// Knex configuration, keyed by environment. Both the Knex CLI and src/db.js
// read from this file so migrations, seeds, and the app stay in sync.

// Load .env so DATABASE_URL is available when running the Knex CLI directly.
require('dotenv').config();

const connection =
  process.env.DATABASE_URL ||
  'postgres://postgres:postgres@localhost:5432/freshcart';

/** @type {Record<string, import('knex').Knex.Config>} */
const config = {
  development: {
    client: 'pg',
    connection,
    pool: { min: 2, max: 10 },
    migrations: {
      directory: './migrations',
      tableName: 'knex_migrations',
    },
    seeds: {
      directory: './seeds',
    },
  },

  production: {
    client: 'pg',
    connection: {
      connectionString: connection,
      // Managed Postgres providers typically require SSL.
      ssl: { rejectUnauthorized: false },
    },
    pool: { min: 2, max: 10 },
    migrations: {
      directory: './migrations',
      tableName: 'knex_migrations',
    },
    seeds: {
      directory: './seeds',
    },
  },
};

module.exports = config;
