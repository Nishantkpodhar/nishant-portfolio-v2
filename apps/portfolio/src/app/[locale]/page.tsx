
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { routing } from "../../i18n/routing";
import PortfolioView from "../../features/portfolio/components/PortfolioView";
import type { PortfolioLocale } from "../../features/portfolio/portfolioTypes";
import { createPageMetadata } from "../../lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
};

export const instant = false;

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: "Metadata"});
  const title = t("title");
  const description = t("description");
  const localizedMetadata = createPageMetadata(locale, title, description);

  return {
    ...localizedMetadata,
    title: { absolute: title },

    applicationName: "Nishant Kumar Portfolio",

    authors: [{ name: "Nishant Kumar" }],

    creator: "Nishant Kumar",

    keywords: [
      "Nishant Kumar",
      "Senior Frontend Developer",
      "Senior Full Stack Developer",
      "React Developer",
      "Next.js Developer",
      "TypeScript Developer",
      "JavaScript Developer",
      "Node.js Developer",
      "React Portfolio",
      "Frontend Engineer",
      "Bengaluru Developer",
    ],

    openGraph: {
      ...(localizedMetadata.openGraph ?? {}),
      siteName: "Nishant Kumar Portfolio",
      locale: {en:"en_US",hi:"hi_IN",de:"de_DE",fr:"fr_FR",es:"es_ES"}[locale] ?? "en_US",
      alternateLocale: routing.locales.filter((supported) => supported !== locale).map((supported) => ({en:"en_US",hi:"hi_IN",de:"de_DE",fr:"fr_FR",es:"es_ES"}[supported])),
    },

    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  return <PortfolioView locale={locale as PortfolioLocale} />;
}
