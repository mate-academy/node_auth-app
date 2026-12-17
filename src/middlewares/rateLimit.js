import { normalizeEmail } from '../utils/validators.js';

const windowMs = 15 * 60_000;
const maxBuckets = 10_000;

export function rateLimit(maxRequests, identify = (req) => req.ip) {
  const buckets = new Map();
  let nextCleanup = 0;

  return (req, res, next) => {
    const now = Date.now();

    if (now >= nextCleanup) {
      for (const [storedKey, storedBucket] of buckets) {
        if (storedBucket.expiresAt <= now) {
          buckets.delete(storedKey);
        }
      }

      nextCleanup = now + 60_000;
    }

    const key = identify(req);

    if (key === undefined) {
      return next();
    }

    let bucket = buckets.get(key);

    if (!bucket || bucket.expiresAt <= now) {
      if (!bucket && buckets.size >= maxBuckets) {
        res.set('Retry-After', '60');

        return res.status(429).json({ message: 'Too many requests' });
      }

      bucket = { count: 0, expiresAt: now + windowMs };
      buckets.set(key, bucket);
    }

    if (bucket.count >= maxRequests) {
      res.set(
        'Retry-After',
        String(Math.ceil((bucket.expiresAt - now) / 1000)),
      );

      return res.status(429).json({ message: 'Too many requests' });
    }

    bucket.count += 1;
    next();
  };
}

export const limitLoginByEmail = rateLimit(30, (req) => {
  const email = normalizeEmail(req.body?.email);

  return typeof email === 'string' && email.length <= 254 ? email : undefined;
});
