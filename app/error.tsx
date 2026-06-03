"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="card-surface max-w-md p-8 text-center">
        <div className="eyebrow mb-3">Something went wrong</div>
        <h1 className="display text-[26px] leading-tight text-ink">
          We hit an unexpected error
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[13.5px] leading-relaxed text-ink-mute">
          The page failed to load. You can try again — if it keeps happening,
          let the team know.
        </p>
        {error?.digest && (
          <p className="mt-4 font-mono text-[11px] text-ink-faint">
            Ref: {error.digest}
          </p>
        )}
        <button
          onClick={reset}
          className="btn-accent mt-6 inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
