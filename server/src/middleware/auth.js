import User from '../models/User.js';
import { verifyToken } from '../utils/auth.js';

export const protect = (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.headers.authorization)?.[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = verifyToken(token);
    if (!decoded.id || !decoded.exp) return res.status(401).json({ message: 'Invalid session' });
    req.user = decoded;
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
  next();
};

export const requireAdmin = async (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  try {
    if (!(await User.exists({ _id: req.user.id, role: 'admin' })))
      return res.status(403).json({ message: 'Admin access required' });
    next();
  } catch (error) {
    next(error);
  }
};

export const protectSelfOrAdmin = (req, res, next) => {
  if (req.user?.id !== req.params.userId) {
    if (req.user?.role === 'admin') return requireAdmin(req, res, next);
    return res.status(403).json({ message: 'You can only access your own progress' });
  }
  next();
};
