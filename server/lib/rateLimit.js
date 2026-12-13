import { config } from '../config.js';

/**
 * Two layers of protection, both in memory:
 *   1. per-client budget (one IP, sliding window)
 *   2. a site-wide daily budget, so a public deployment cannot burn the
 *      owner's free-tier quota in one morning.
 *
 * On a single long-lived server this is exact. On serverless (Vercel) each
 * instance keeps its own counters, so the cap is best effort per instance —
 * a shared store is the upgrade path. Documented in README.
 */

const buckets = new Map();
let daily = { day: null, count: 0 };

const today = () => new Date().toISOString().slice(0, 10);

export const tooManyRequests = {
  code: 'rate_limited',
  message: 'عدد الطلبات كبير الآن، جرّب بعد شوي. / Too many requests right now — try again in a moment.',
};

export const dailyBudgetSpent = {
  code: 'daily_limit',
  message: 'وصل الموقع حده اليومي من الطلبات، جرّب باجر. / Aura has used its free daily quota — try again tomorrow.',
};

function takeDailySlot() {
  const day = today();
  if (daily.day !== day) daily = { day, count: 0 };
  if (daily.count >= config.dailyLimit) return false;
  daily.count += 1;
  return true;
}

/** Middleware: per-IP window budget, then the shared daily budget. */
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
        const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retryAfter));
        return res.status(429).json({ error: { ...tooManyRequests, retryAfter } });
      }
    }

    if (!takeDailySlot()) {
      return res.status(429).json({ error: dailyBudgetSpent });
    }

    if (buckets.size > 5000) {
      for (const [ip, entry] of buckets) if (now > entry.resetAt) buckets.delete(ip);
    }
    return next();
  };
}

/** Read-only view for /api/health, without consuming budget. */
export function budgetSnapshot() {
  const day = today();
  const used = daily.day === day ? daily.count : 0;
  return { dailyLimit: config.dailyLimit, dailyUsed: used, perClientPerMinute: config.rateLimitMax };
}
