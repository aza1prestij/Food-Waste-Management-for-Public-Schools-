import Link from "next/link";

// One page for "doesn't exist" and "not yours" (404, not 403), so record IDs can't be probed.
export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-frame p-6">
      <div className="w-full max-w-[430px] rounded-3xl bg-canvas p-8">
        <div className="num text-5xl text-brand">404</div>
        <h1 className="mt-3 font-display text-2xl font-semibold">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-2">
          The link may be old, or this record belongs to a school you&apos;re not assigned to. If you need access, ask
          your programme lead.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/" className="btn">
            Go to home
          </Link>
          <Link href="/log" className="btn-secondary">
            Log today&apos;s weights
          </Link>
        </div>
      </div>
    </main>
  );
}
