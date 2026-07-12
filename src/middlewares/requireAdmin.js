'use strict';

const ApiError = require('../common/ApiError');

// Must run AFTER `authenticate` (it needs req.user). Restricts a route to
// users with role 'admin'. Reusable by any future admin-only module.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'FORBIDDEN', 'Admin access required'));
  }
  return next();
}

module.exports = requireAdmin;
