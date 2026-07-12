'use strict';

const ApiError = require('../common/ApiError');

// Central error handler. Renders ApiError instances as { error: { code,
// message } } with their status; everything else becomes a generic 500 (and is
// logged server-side so real bugs are visible without leaking internals).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details !== undefined) {
      body.error.details = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  // eslint-disable-next-line no-console
  console.error('Unhandled error:', err);
  return res
    .status(500)
    .json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
}

module.exports = errorHandler;
