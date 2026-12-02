"use client";

import Image from "next/image";
import { useState } from "react";
import type { ReactNode } from "react";
import type { CardAction, CardMetadata, CardVariant, PortfolioCard } from "../../features/portfolio/portfolioTypes";
import LoadingState from "./LoadingState";
import EmptyState from "./EmptyState";
import { useTranslations } from "next-intl";

export interface MasterCardProps {
  variant: CardVariant;
  card?: PortfolioCard;
  title?: string;
  subtitle?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  icon?: ReactNode;
  badge?: string;
  tags?: string[];
  metadata?: CardMetadata[];
  actions?: CardAction[];
  links?: CardAction[];
  contributions?: string[];
  children?: ReactNode;
  layout?: "vertical" | "horizontal";
  loading?: boolean;
  emptyMessage?: string;
}

const variantStyles: Record<CardVariant, string> = {
  default: "bg-[var(--surface)]",
  profile: "bg-[var(--surface)]",
  skill: "bg-[var(--background)]",
  experience: "bg-[var(--surface-muted)]",
  project: "bg-[var(--surface)]",
  contact: "bg-[var(--surface-muted)]",
  statistics: "bg-[var(--surface)]",
  feature: "bg-[var(--surface)]",
};

export default function MasterCard(props: MasterCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const t = useTranslations("Common");
  const card = props.card;
  const title = props.title ?? card?.title;
  const subtitle = props.subtitle ?? card?.subtitle;
  const description = props.description ?? card?.description;
  const image = props.image ?? card?.image;
  const imageAlt = props.imageAlt ?? card?.imageAlt ?? title ?? "";
  const icon = props.icon ?? card?.icon;
  const badge = props.badge ?? card?.badge;
  const tags = props.tags ?? card?.tags ?? [];
  const metadata = props.metadata ?? card?.metadata ?? [];
  const actions = props.actions ?? card?.actions ?? [];
  const links = props.links ?? card?.links ?? [];
  const contributions = props.contributions ?? card?.contributions ?? [];

  if (props.loading) return <LoadingState label={t("loading")} rows={1} />;
  if (props.emptyMessage && !title && !description && !props.children) return <EmptyState message={props.emptyMessage} />;

  return <article className={`overflow-hidden rounded-2xl border border-[var(--border)] p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-violet-500/40 hover:shadow-lg ${variantStyles[props.variant]} ${props.layout === "horizontal" ? "sm:flex sm:items-start sm:gap-6" : ""}`}>
    {image && !imageFailed ? <Image src={image} alt={imageAlt} width={640} height={360} sizes="(max-width: 768px) 100vw, 50vw" unoptimized={image.startsWith("http")} onError={() => setImageFailed(true)} className="mb-5 h-48 w-full rounded-xl object-cover" /> : image ? <div role="img" aria-label={imageAlt} className="mb-5 flex h-48 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-sm text-[var(--muted)]">{t("imageUnavailable")}</div> : null}
    <div className="min-w-0 flex-1">
      {(icon || badge) && <div className="mb-4 flex items-center justify-between gap-3">
        {icon && <span aria-hidden="true" className="text-2xl">{icon}</span>}
        {badge && <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-500">{badge}</span>}
      </div>}
      {title && <h3 className="text-xl font-semibold text-[var(--foreground)]">{title}</h3>}
      {subtitle && <p className="mt-2 text-sm font-medium text-violet-500">{subtitle}</p>}
      {description && <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--muted)]">{description}</p>}
      {metadata.length > 0 && <dl className="mt-4 grid gap-3 sm:grid-cols-2">{metadata.filter((item) => item.value).map((item) => <div key={`${item.label}-${item.value}`}><dt className="text-xs text-[var(--muted)]">{item.label}</dt><dd className="mt-1 text-sm text-[var(--foreground-secondary)]">{item.value}</dd></div>)}</dl>}
      {contributions.length > 0 && <ul className="mt-4 space-y-2">{contributions.map((item) => <li key={item} className="flex gap-2 text-sm leading-6 text-[var(--muted)]"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />{item}</li>)}</ul>}
      {tags.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{tags.map((tag) => <li key={tag} className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs text-[var(--foreground-secondary)]">{tag}</li>)}</ul>}
      {links.length > 0 && <ul className="mt-5 space-y-3">{links.map((link) => <li key={`${link.label}-${link.href}`}><a href={link.href} target={link.external ? "_blank" : undefined} rel={link.external ? "noopener noreferrer" : undefined} className="text-sm text-violet-500 hover:underline">{link.label} ↗</a></li>)}</ul>}
      {props.children}
      {actions.length > 0 && <div className="mt-5 flex flex-wrap gap-3">{actions.map((action) => <a key={`${action.label}-${action.href}`} href={action.href} target={action.external ? "_blank" : undefined} rel={action.external ? "noopener noreferrer" : undefined} className="inline-flex items-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500">{action.label}</a>)}</div>}
    </div>
  </article>;
}
