
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { hasLocale } from "next-intl";
import {
  getMessages,
  setRequestLocale,
} from "next-intl/server";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import Script from "next/script";
import { routing } from "../../i18n/routing";
import StoreProvider from "../../components/providers/StoreProvider";
import AnalyticsConsentTracker from "../../components/analytics/AnalyticsConsentTracker";
import { siteUrl } from "../../lib/seo";
import "../globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const themeScript = `
(function () {
  try {
    var savedTheme = localStorage.getItem("nishant-portfolio-theme");

    var theme = savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";

    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  } catch (error) {
    document.documentElement.classList.remove("dark");
  }
})();
`;

export const metadata: Metadata = {
  metadataBase: siteUrl,
};

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={inter.className}>
        <Script
          id="theme-initializer"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <StoreProvider>
          <NextIntlClientProvider messages={messages}>
            {children}
            <AnalyticsConsentTracker />
          </NextIntlClientProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
