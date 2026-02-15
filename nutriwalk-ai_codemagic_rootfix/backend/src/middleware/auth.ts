import type { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";

declare global {
  namespace Express {
    interface Request {
      user: { id: string; claims?: any };
    }
  }
}

async function verifyJwt(token: string): Promise<{ sub: string; claims: any } | null> {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) return null;

  try {
    const enc = new TextEncoder();
    const { payload } = await jwtVerify(token, enc.encode(secret));
    const sub = String((payload as any).sub ?? (payload as any).user_id ?? "");
    if (!sub) return null;
    return { sub, claims: payload };
  } catch {
    return null;
  }
}

/**
 * Auth middleware:
 * - Dev: you can send `x-debug-user: some-user-id`
 * - Production: if `SUPABASE_JWT_SECRET` is set, verify JWT and use `sub` as user id
 * - Fallback: treat Bearer token as a user id (NOT for production)
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const debugUser = req.header("x-debug-user");
  if (debugUser) {
    req.user = { id: debugUser };
    return next();
  }

  const auth = req.header("authorization");
  if (!auth?.startsWith("Bearer ")) return res.status(401).json({ error: "Missing Authorization header" });
  const token = auth.slice("Bearer ".length).trim();

  const verified = await verifyJwt(token);
  if (verified) {
    req.user = { id: verified.sub, claims: verified.claims };
    return next();
  }

  // Demo fallback
  req.user = { id: token || "anon" };
  return next();
}
