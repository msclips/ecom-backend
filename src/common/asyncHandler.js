'use strict';

// Wraps an async route handler so a rejected promise is forwarded to Express'
// error middleware instead of hanging the request.
module.exports = function asyncHandler(fn) {
  return function asyncHandlerWrap(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
