/**
 * Custom operational error with HTTP status code.
 */
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

/**
 * Wraps async Express route handlers to forward errors cleanly.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Centralized Express error handler translating MySQL errors into clear HTTP responses.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Handle MySQL/MariaDB custom trigger SIGNAL errors (SQLSTATE '45000')
  if (err.sqlState === '45000') {
    return res.status(409).json({
      message: err.sqlMessage || err.message || 'Database business rule violation.'
    });
  }

  // Handle MySQL duplicate key
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      message: 'A record with this unique value (code, email, or room/bed) already exists.'
    });
  }

  // Handle MySQL foreign key restriction (e.g., deleting referenced record)
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({
      message: 'Cannot delete this record because it is referenced by existing hospital records.'
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({
      message: 'Referenced parent record (patient, doctor, department, or room) does not exist.'
    });
  }

  if (err.code === 'ER_CONSTRAINT_FAILED') {
    return res.status(400).json({
      message: 'Input violates a database CHECK constraint. Please verify numeric values and ranges.'
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json({
    message: err.isOperational ? err.message : (err.message || 'Internal server error')
  });
}

module.exports = {
  AppError,
  asyncHandler,
  errorHandler
};
