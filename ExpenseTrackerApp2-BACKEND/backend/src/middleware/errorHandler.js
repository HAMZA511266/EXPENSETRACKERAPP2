// 404 handler — runs when no route matched the request
function notFound(req, res, next) {
  res.status(404).json({message: `Route not found: ${req.method} ${req.originalUrl}`});
}

// Centralized error handler — every thrown/rejected error in the app ends up here.
// Express 5 automatically forwards rejected promises from async route handlers,
// so we don't need to wrap every controller in try/catch + next(err).
function errorHandler(err, req, res, next) {
  console.error(err.stack || err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({message: 'Invalid ID format'});
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({message: messages.join(', ')});
  }

  // Duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({message: `${field} already in use`});
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Server error',
  });
}

module.exports = {notFound, errorHandler};
