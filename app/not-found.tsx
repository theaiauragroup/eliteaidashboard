import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="text-center">
        <div className="eyebrow mb-3">Error 404</div>
        <h1 className="display text-[64px] leading-none text-ink">404</h1>
        <p className="mx-auto mt-4 max-w-sm text-[14px] leading-relaxed text-ink-mute">
          We couldn&apos;t find that page. It may have moved, or the link is no
          longer valid.
        </p>
        <Link
          href="/dashboard"
          className="btn-accent mt-7 inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
