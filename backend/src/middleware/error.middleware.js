const fs = require('fs');

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};

// Upload and database validation errors are the client's fault, not a crash.
const toClientError = (err) => {
  if (err.name === 'MulterError') {
    return new AppError(
      err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller.' : 'Invalid photo upload.',
      400
    );
  }

  if (err.name === 'ValidationError' && err.errors) {
    return new AppError(`Invalid value for: ${Object.keys(err.errors).join(', ')}.`, 400);
  }

  if (err.code === 11000) {
    return new AppError(`That ${Object.keys(err.keyPattern || {})[0] || 'value'} is already in use.`, 409);
  }

  if (err.name === 'CastError') {
    return new AppError(`Invalid value for: ${err.path}.`, 400);
  }

  return err;
};

const errorHandler = (error, req, res, next) => {
  // A rejected request must not leave its uploaded photo behind.
  if (req.file?.path) {
    fs.unlink(req.file.path, () => {});
  }

  const err = toClientError(error);

  if (res.headersSent) {
    return next(err);
  }

  const statusCode = Number(err.statusCode) || 500;
  const expose = err instanceof AppError || (statusCode >= 400 && statusCode < 500) || statusCode === 503;
  const message = expose ? (err.message || 'Request failed.') : 'Internal server error.';

  if (statusCode >= 500) {
    console.error(err.message);
  }

  res.status(statusCode).json({
    success: false,
    message
  });
};

module.exports = {
  AppError,
  errorHandler,
  notFoundHandler
};
