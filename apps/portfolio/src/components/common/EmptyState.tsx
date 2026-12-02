interface EmptyStateProps { message: string }

export default function EmptyState({ message }: EmptyStateProps) {
  return <p role="status" className="rounded-2xl border border-dashed border-[var(--border)] px-6 py-10 text-center text-sm text-[var(--muted)]">{message}</p>;
}
