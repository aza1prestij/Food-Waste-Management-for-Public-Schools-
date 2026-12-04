"use client";
import Link from "next/link";
import { useEffect } from "react";

// A polite message with no code on screen; the detail is in the server logs.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-frame p-6">
      <div className="w-full max-w-[430px] rounded-3xl bg-canvas p-8">
        <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-2">
          This page didn&apos;t load. Try again in a moment. If it keeps happening, tell your programme lead
          {error.digest ? ` and quote reference ${error.digest}` : ""}.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button onClick={reset} className="btn">
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Go to home
          </Link>
        </div>
      </div>
    </main>
  );
}
