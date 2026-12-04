"use client";
// Where the emailed sign-in link lands. Neon Auth adds a one-time verifier to this URL; the browser
// auth client swaps it for a session cookie (through /api/auth), then we load the app with a full
// page load so the server sees the new session.
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function AuthCallbackPage() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authClient.getSession();
        const user = res && typeof res === "object" && "data" in res ? res.data?.user : null;
        if (cancelled) return;
        if (user) window.location.replace("/");
        else setFailed(true);
      } catch (err) {
        console.error(err);
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-frame p-6">
      <div className="w-full max-w-[430px] rounded-3xl bg-canvas p-8 text-center">
        {failed ? (
          <>
            <h1 className="font-display text-2xl font-semibold">That link didn&apos;t work</h1>
            <p className="mt-3 text-sm text-muted-2">
              It may have expired (links last 15 minutes) or been used already. Open it in the same browser you
              asked for it from, or ask for a new one.
            </p>
            <a href="/sign-in" className="btn mt-6 w-full">
              Get a new link
            </a>
          </>
        ) : (
          <p className="text-sm text-muted-2" role="status">
            Signing you in…
          </p>
        )}
      </div>
    </main>
  );
}
