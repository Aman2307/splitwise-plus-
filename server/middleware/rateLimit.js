const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 10;
const buckets = new Map();

const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, WINDOW_MS);
cleanup.unref();

module.exports = (req, res, next) => {
  const now = Date.now();
  const key = req.ip;
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }

  if (bucket.count >= MAX_REQUESTS) {
    res.set('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
    return res.status(429).json({ message: 'Too many authentication attempts. Try again later.' });
  }

  bucket.count++;
  next();
};
