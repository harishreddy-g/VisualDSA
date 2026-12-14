import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';

// A local API without a configured secret accepts only tokens from this process.
const temporarySecret = randomBytes(32);
const signingKey = () => process.env.JWT_SECRET || temporarySecret;

export const generateToken = (user) => jwt.sign({ id: user._id, role: user.role }, signingKey(), { expiresIn: '7d' });
export const verifyToken = (token) => jwt.verify(token, signingKey(), { algorithms: ['HS256'] });
