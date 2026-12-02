import MasterCard from "../common/MasterCard";
import type { CardAction, PortfolioData, PortfolioSection } from "../../features/portfolio/portfolioTypes";

interface HeroProps {
  section: PortfolioSection;
  hero: PortfolioData["hero"];
  profile: PortfolioData["profile"];
  profileLabels: { experience: string; frontend: string; backend: string; learning: string };
  socialLinks: CardAction[];
  technologiesLabel: string;
}

export default function Hero({ section, hero, profile, profileLabels, socialLinks, technologiesLabel }: HeroProps) {
  const profileMetadata = [
    { label: profileLabels.experience, value: profile.experience },
    { label: profileLabels.frontend, value: profile.frontend },
    { label: profileLabels.backend, value: profile.backend },
    { label: profileLabels.learning, value: profile.learning },
  ];

  return <section id={section.id} className="relative flex min-h-[90vh] scroll-mt-24 items-center overflow-hidden px-5 py-24 sm:px-8 lg:px-12">
    <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
    <div aria-hidden="true" className="pointer-events-none absolute right-0 bottom-10 h-72 w-72 rounded-full bg-blue-600/10 blur-[120px] sm:-right-40 sm:h-96 sm:w-96" />
    <div className="relative mx-auto grid w-full max-w-6xl items-center gap-16 lg:grid-cols-2">
      <div>
        <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"><span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-green-400" />{hero.availability}</p>
        <p className="mb-3 text-lg text-[var(--muted)]">{hero.greeting}</p>
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">{hero.name}</h1>
        <h2 className="mt-5 bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-2xl font-semibold leading-snug text-transparent sm:text-3xl">{section.title}</h2>
        <p className="mt-7 max-w-xl text-base leading-8 text-[var(--muted)]">{hero.description}</p>
        <ul className="mt-8 flex flex-wrap gap-2" aria-label={technologiesLabel}>{hero.technologies.map((technology) => <li key={technology} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--foreground-secondary)]">{technology}</li>)}</ul>
        <div className="mt-10 flex flex-wrap gap-4">{hero.actions.map((action) => <a key={action.href} href={action.href} className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500">{action.label}</a>)}</div>
        <div className="mt-8 flex items-center gap-5 text-sm">{socialLinks.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="text-[var(--muted)] transition hover:text-[var(--foreground)]">{link.label} ↗</a>)}</div>
      </div>
      <div className="mx-auto w-full max-w-md"><MasterCard variant="profile" title={profile.name} subtitle={profile.role} metadata={profileMetadata} badge={hero.availability} description={hero.focusDescription} /></div>
    </div>
  </section>;
}
