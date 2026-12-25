import config from '../config/index.js';

/**
 * Central error handler. Must be registered last, after all routes.
 * Express 5 forwards rejected async handlers here automatically.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status = err.code === 'LIMIT_FILE_SIZE' ? 400 : (err.status || err.statusCode || 500);

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    message: err.message || 'Internal server error',
    ...(config.env === 'development' && { stack: err.stack }),
  });
};

export default errorHandler;
