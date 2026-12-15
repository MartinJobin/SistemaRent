import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "node:crypto";

type Bucket = { count: number; resetAt: number };

export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  res.setHeader("X-Request-Id", req.header("x-request-id")?.slice(0, 100) || randomUUID());
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  next();
}

export function rateLimit(options: { windowMs: number; limit: number; prefix: string }) {
  const buckets = new Map<string, Bucket>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${options.prefix}:${req.ip || req.socket.remoteAddress || "unknown"}`;
    const current = buckets.get(key);
    const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + options.windowMs } : current;
    bucket.count += 1; buckets.set(key, bucket);
    res.setHeader("RateLimit-Limit", String(options.limit));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, options.limit - bucket.count)));
    res.setHeader("RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));
    if (buckets.size > 5_000) for (const [id, value] of buckets) if (value.resetAt <= now) buckets.delete(id);
    if (bucket.count > options.limit) return res.status(429).json({ error: "Demasiadas solicitudes. Intenta nuevamente más tarde." });
    next();
  };
}
