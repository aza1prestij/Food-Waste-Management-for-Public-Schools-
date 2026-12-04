import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;
let instance: NeonAuth | null = null;

/** Managed Better Auth (Neon Auth). Created lazily so builds work without auth env vars. */
export function neonAuth(): NeonAuth {
  if (instance) return instance;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) {
    throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set.");
  }
  // "lax" so the session survives arriving from a link in an email (a cross-site navigation).
  instance = createNeonAuth({ baseUrl, cookies: { secret, sameSite: "lax" } });
  return instance;
}

export const authConfigured = () => !!process.env.NEON_AUTH_BASE_URL && !!process.env.NEON_AUTH_COOKIE_SECRET;
