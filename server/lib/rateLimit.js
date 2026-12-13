import { config } from '../config.js';

const buckets = new Map();

/** Small in-memory limiter: enough to stop runaway clients on a single instance. */
export function rateLimit({ windowMs = config.rateLimitWindowMs, max = config.rateLimitMax } = {}) {
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
    } else {
      bucket.count += 1;
      if (bucket.count > max) {
        const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
        res.setHeader('Retry-After', String(retryAfter));
        return res.status(429).json({
          error: {
            code: 'rate_limited',
            message: `Too many requests. Try again in ${retryAfter}s.`,
          },
        });
      }
    }

    if (buckets.size > 5000) {
      for (const [ip, b] of buckets) if (now > b.resetAt) buckets.delete(ip);
    }
    return next();
  };
}
