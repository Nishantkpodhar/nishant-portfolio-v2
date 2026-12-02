interface FooterProps {
  name: string;
  copyright: string;
}

export default function Footer({ name, copyright }: FooterProps) {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--background)] px-5 py-8 text-center text-sm text-[var(--muted)]">
      © 2026 {name}. {copyright}
    </footer>
  );
}
