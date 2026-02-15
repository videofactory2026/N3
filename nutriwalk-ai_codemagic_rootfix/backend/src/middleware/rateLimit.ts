import type { Request, Response, NextFunction } from "express";

const hits = new Map<string, { count: number; windowStart: number }>();

export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const userId = req.user?.id || "anon";
  const key = `${userId}:${req.path}`;
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const max = 60;

  const entry = hits.get(key);
  if (!entry || now - entry.windowStart > windowMs) {
    hits.set(key, { count: 1, windowStart: now });
    return next();
  }

  if (entry.count >= max) return res.status(429).json({ error: "Rate limit exceeded. Try later." });

  entry.count += 1;
  hits.set(key, entry);
  return next();
}
