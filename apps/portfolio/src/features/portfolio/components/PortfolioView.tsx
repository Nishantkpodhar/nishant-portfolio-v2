"use client";

import Navbar from "../../../components/layout/Navbar";
import Footer from "../../../components/layout/Footer";
import LoadingState from "../../../components/common/LoadingState";
import ErrorState from "../../../components/common/ErrorState";
import EmptyState from "../../../components/common/EmptyState";
import About from "../../../components/sections/About";
import Skills from "../../../components/sections/Skills";
import Experience from "../../../components/sections/Experience";
import Projects from "../../../components/sections/Projects";
import Hero from "../../../components/sections/Hero";
import ContactForm from "../../../components/forms/ContactForm";
import { useGetPortfolioQuery } from "../portfolioApi";
import type { PortfolioLocale, PortfolioSection } from "../portfolioTypes";
import { getPortfolioViewState } from "../portfolioViewState";
import { useTranslations } from "next-intl";

export default function PortfolioView({ locale }: { locale: PortfolioLocale }) {
  const { currentData, isError, isLoading, refetch } = useGetPortfolioQuery(locale, {
    refetchOnMountOrArgChange: true,
  });
  const common = useTranslations("Common");
  const heroLabels = useTranslations("Hero");
  const viewState = getPortfolioViewState(currentData, isLoading, isError);

  if (viewState === "loading") return <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-5 py-12"><LoadingState label={common("loading")} rows={5} /></main>;
  if (viewState === "error") return <main className="mx-auto min-h-screen max-w-3xl px-5 py-16"><ErrorState title={common("errorTitle")} message={common("errorMessage")} retryLabel={common("retry")} onRetry={refetch} /></main>;
  if (viewState === "empty") return <main className="mx-auto min-h-screen max-w-3xl px-5 py-16"><EmptyState message={common("emptyPortfolio")} /></main>;
  const data = currentData;
  if (!data) return <main className="mx-auto min-h-screen max-w-3xl px-5 py-16"><ErrorState title={common("errorTitle")} message={common("errorMessage")} retryLabel={common("retry")} onRetry={refetch} /></main>;

  const profileLabels = {
    experience: heroLabels("experienceLabel"),
    frontend: heroLabels("frontendLabel"),
    backend: heroLabels("backendLabel"),
    learning: heroLabels("learningLabel"),
  };
  const socialLinks = data.contact.items[0]?.links ?? [];

  const renderSection = (section: PortfolioSection) => {
    if (!section.enabled) return null;
    switch (section.id) {
      case "home": return <Hero key={section.id} section={section} hero={data.hero} profile={data.profile} profileLabels={profileLabels} socialLinks={socialLinks} technologiesLabel={common("technologies")} />;
      case "about": return <About key={section.id} section={section} />;
      case "skills": return <Skills key={section.id} section={section} />;
      case "experience": return <Experience key={section.id} section={section} />;
      case "projects": return <Projects key={section.id} section={section} />;
      case "contact": return <ContactForm key={section.id} section={section} />;
      default: return null;
    }
  };

  return <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300">
    <Navbar name={data.profile.name} navigation={data.navigation} role={data.profile.role} />
    {data.sections.slice().sort((a, b) => a.order - b.order).map(renderSection)}
    <Footer name={data.profile.name} copyright={data.footer.copyright} />
  </main>;
}
