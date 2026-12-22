import User from '../models/User.js';

/**
 * Requires req.user (set by authMiddleware) to have role === 'admin'.
 * Always checks the live User record so role revocations take effect immediately.
 */
const adminMiddleware = async (req, res, next) => {
  try {
    if (!req.user?.sub) {
      return res.status(401).json({ message: 'Please log in.' });
    }
    const user = await User.findById(req.user.sub).select('role');
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Permission denied' });
    }
    return next();
  } catch (err) {
    return next(err);
  }
};

export default adminMiddleware;
