'use strict';

const jwt = require('jsonwebtoken');

const config = require('../config');
const ApiError = require('../common/ApiError');

// Verifies a Bearer JWT and attaches req.user = { id, role }. Reusable by later
// chunks to protect routes. Signature is verified with the SAME secret the auth
// service signs with (config.jwt.secret).
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(
      new ApiError(401, 'UNAUTHORIZED', 'Missing or malformed Authorization header')
    );
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (err) {
    return next(new ApiError(401, 'TOKEN_INVALID', 'Invalid or expired token'));
  }
}

module.exports = authenticate;
