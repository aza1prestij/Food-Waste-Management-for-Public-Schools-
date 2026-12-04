"use client";
import { createAuthClient } from "@neon/auth/next";

// Browser auth client; talks to /api/auth (proxied to Neon Auth by the route handler).
export const authClient = createAuthClient();
