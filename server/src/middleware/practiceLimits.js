import { protect } from './auth.js';

// Bound memory and provider usage even for unauthenticated practice. These
// counters are per API process. Use a shared gateway for multi-instance quotas.
export function perMinute(perClient, globalLimit, identity = req => req.ip) {
  let start = Date.now();
  const counts = new Map();
  let total = 0;
  return (req, res, next) => {
    if (Date.now() - start >= 60000) {
      counts.clear();
      total = 0;
      start = Date.now();
    }
    const key = identity(req);
    const count = counts.get(key) || 0;
    if (count >= perClient || total >= globalLimit) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((start + 60000 - Date.now()) / 1000))));
      return res.status(429).json({ message: 'Please wait a minute before trying again.' });
    }
    counts.set(key, count + 1);
    total++;
    next();
  };
}

export const limitContact = perMinute(5, 60);
export const limitRuns = perMinute(45, 240);
const limitAi = perMinute(10, 60);
export const tutorAccess = [protect, limitAi];
export function homeTutorAccess(req, res, next) {
  if (process.env.GEMINI_GUEST_ACCESS === 'false') return res.status(403).json({ message: 'Live guest AI is disabled.' });
  return limitAi(req, res, next);
}
