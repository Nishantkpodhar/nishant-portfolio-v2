interface ErrorStateProps { title?: string; message?: string; retryLabel?: string; onRetry?: () => void }

export default function ErrorState({ title = "Content unavailable", message = "Please try again in a moment.", retryLabel = "Try again", onRetry }: ErrorStateProps) {
  return <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-[var(--foreground)]">
    <h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm text-[var(--muted)]">{message}</p>
    {onRetry && <button type="button" onClick={onRetry} className="mt-4 rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:border-violet-500">{retryLabel}</button>}
  </div>;
}
