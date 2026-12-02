import type { CardVariant, PortfolioCard, SectionLayout } from "../../features/portfolio/portfolioTypes";
import EmptyState from "./EmptyState";
import ErrorState from "./ErrorState";
import LoadingState from "./LoadingState";
import MasterCard from "./MasterCard";
import { useTranslations } from "next-intl";

export interface DynamicSectionProps {
  sectionId: string;
  title: string;
  subtitle?: string;
  description?: string;
  layout: SectionLayout;
  columns?: 1 | 2 | 3 | 4;
  cardVariant: CardVariant;
  items: PortfolioCard[];
  visibility?: boolean;
  loading?: boolean;
  error?: string | null;
  emptyMessage: string;
  onRetry?: () => void;
}

const columnClasses = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-2 lg:grid-cols-3",
  4: "md:grid-cols-2 lg:grid-cols-4",
} as const;

export default function DynamicSection({
  sectionId, title, subtitle, description, layout, columns = 2, cardVariant,
  items, visibility = true, loading = false, error = null,
  emptyMessage, onRetry,
}: DynamicSectionProps) {
  const common = useTranslations("Common");
  if (!visibility) return null;

  return <section id={sectionId} className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--background)] px-5 py-20 text-[var(--foreground)] sm:px-8 lg:px-12">
    <div className="mx-auto max-w-6xl">
      {(subtitle || title || description) && <header className="mb-12 text-center">
        {subtitle && <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-violet-400">{subtitle}</p>}
        {title && <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">{title}</h2>}
        {description && <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-[var(--muted)] sm:text-base">{description}</p>}
      </header>}
      {loading ? <LoadingState label={common("loading")} /> : error ? <ErrorState title={common("errorTitle")} message={error} retryLabel={common("retry")} onRetry={onRetry} /> : items.length === 0 ? <EmptyState message={emptyMessage} /> :
        <div className={layout === "list" ? "space-y-5" : `grid gap-5 ${columnClasses[columns]}`}>
          {items.map((item) => <MasterCard key={item.id} variant={cardVariant} card={item} layout={layout === "list" ? "horizontal" : "vertical"} />)}
        </div>}
    </div>
  </section>;
}
