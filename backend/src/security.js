const windows = new Map();

export function rateLimit({ name, limit, windowMs }) {
  return (req, res, next) => {
    const key = `${name}:${req.ip}`;
    const now = Date.now();
    let bucket = windows.get(key);
    if (!bucket || bucket.expiresAt <= now) {
      bucket = { count: 0, expiresAt: now + windowMs };
      windows.set(key, bucket);
    }
    bucket.count += 1;
    res.setHeader('RateLimit-Limit', limit);
    res.setHeader('RateLimit-Remaining', Math.max(0, limit - bucket.count));
    if (bucket.count > limit) return res.status(429).json({ error: 'Too many attempts. Wait a while and try again.' });
    next();
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of windows) if (bucket.expiresAt <= now) windows.delete(key);
}, 60_000).unref();
