import { neonAuth } from "@/server/neon-auth";

// Proxies Managed Better Auth (Neon Auth) requests, including magic-link verification.
const handler = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE") =>
  async (request: Request, ctx: { params: Promise<{ path: string[] }> }) => {
    const handlers = neonAuth().handler();
    return handlers[method](request, ctx);
  };

export const GET = handler("GET");
export const POST = handler("POST");
export const PUT = handler("PUT");
export const PATCH = handler("PATCH");
export const DELETE = handler("DELETE");
