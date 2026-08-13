/**
 * Wraps an async route handler so rejections reach the error middleware.
 * Express 5 already does this for you; kept for explicitness and for any
 * handler that returns a non-native thenable.
 *
 *   router.get('/', asyncHandler(async (req, res) => { ... }));
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
