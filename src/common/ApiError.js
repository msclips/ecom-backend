'use strict';

// Operational error carrying an HTTP status + machine-readable code. Controllers
// and services throw these; the central error handler renders them as
// consistent JSON. Anything that is NOT an ApiError is treated as a 500.
class ApiError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    // Optional structured payload (e.g. which items failed) surfaced to clients.
    if (details !== undefined) {
      this.details = details;
    }
  }

  static badRequest(message, code = 'BAD_REQUEST') {
    return new ApiError(400, code, message);
  }

  static notFound(message, code = 'NOT_FOUND') {
    return new ApiError(404, code, message);
  }
}

module.exports = ApiError;
