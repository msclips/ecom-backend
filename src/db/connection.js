'use strict';

// Shared Knex database instance for the whole app.
//
// Configuration lives in knexfile.js so that the Knex CLI (migrations, seeds)
// and the running application read the exact same settings. We pick the config
// block matching NODE_ENV, defaulting to "development".

const knex = require('knex');

const knexConfig = require('../../knexfile');

const environment = process.env.NODE_ENV || 'development';
const config = knexConfig[environment];

if (!config) {
  throw new Error(`No Knex configuration found for NODE_ENV="${environment}"`);
}

// A single connection pool is created here and reused across the process.
const db = knex(config);

module.exports = db;
