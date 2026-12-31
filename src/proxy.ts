import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, neonAuth } from "@/server/neon-auth";

// Runs before every page request. Neon Auth's middleware refreshes sessions and sends signed-out
// visitors to /sign-in. The magic link itself is completed by /auth/callback in the browser.
// Pages still check the session and role themselves (src/server/auth.ts).

let authMiddleware: ((req: NextRequest) => Promise<Response>) | null = null;

export default async function proxy(request: NextRequest) {
  const devBypass = process.env.NODE_ENV === "development" && !process.env.VERCEL && !!process.env.DEV_AUTH_EMAIL;
  if (devBypass || !authConfigured()) return NextResponse.next();
  authMiddleware ??= neonAuth().middleware({
    loginUrl: "/sign-in",
    publicRoutes: ["/sign-in", "/sop", "/sop/recovery", "/auth/callback", "/api/auth"],
  }) as (req: NextRequest) => Promise<Response>;
  return authMiddleware(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|webp)$).*)"],
};
