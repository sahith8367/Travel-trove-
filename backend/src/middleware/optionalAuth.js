import jwt from 'jsonwebtoken';
import config from '../config/index.js';

// Attaches req.user if a valid Bearer token is present — does NOT block if missing/invalid.
// Use on routes that are public but need to know who the caller is (e.g. public itineraries).
const optionalAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(auth.slice(7), config.jwtSecret);
    } catch {
      // Invalid or expired token — treat as unauthenticated, don't block
    }
  }
  next();
};

export default optionalAuth;
