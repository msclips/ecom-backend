'use strict';

const ApiError = require('../common/ApiError');

// Minimal in-memory fixed-window rate limiter. Per-process only — fine for dev
// and a single instance. Swap for a shared store (e.g. Redis) behind this same
// interface when running multiple instances.
module.exports = function rateLimit({ windowMs, max }) {
  const hits = new Map(); // key -> { count, resetAt }

  return function rateLimiter(req, res, next) {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return next(
        new ApiError(429, 'RATE_LIMITED', 'Too many requests, please try again later')
      );
    }

    return next();
  };
};
