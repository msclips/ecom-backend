'use strict';

const ApiError = require('../common/ApiError');

// Catches any request that matched no route and hands a 404 to the error
// handler so unknown routes return the same JSON shape as other errors.
function notFound(req, res, next) {
  next(
    ApiError.notFound(
      `Route ${req.method} ${req.originalUrl} not found`,
      'ROUTE_NOT_FOUND'
    )
  );
}

module.exports = notFound;
