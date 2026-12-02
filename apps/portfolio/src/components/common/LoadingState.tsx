interface LoadingStateProps { label?: string; rows?: number }

export default function LoadingState({ label = "Loading portfolio content", rows = 3 }: LoadingStateProps) {
  return <div aria-live="polite" aria-busy="true" className="space-y-4">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]" />)}
  </div>;
}
