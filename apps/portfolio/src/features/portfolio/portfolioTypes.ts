export const portfolioLocales = ["en", "hi", "de", "fr", "es"] as const;
export type PortfolioLocale = (typeof portfolioLocales)[number];
export type CardVariant = "default" | "profile" | "skill" | "experience" | "project" | "contact" | "statistics" | "feature";
export type SectionLayout = "grid" | "list" | "feature";

export interface CardAction {
  label: string;
  href: string;
  external?: boolean;
}

export interface CardMetadata {
  label: string;
  value: string;
}

export interface PortfolioCard {
  id: string;
  type: CardVariant;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  icon?: string;
  badge?: string;
  tags?: string[];
  metadata?: CardMetadata[];
  actions?: CardAction[];
  links?: CardAction[];
  contributions?: string[];
}

export interface PortfolioSection {
  id: string;
  type: CardVariant;
  enabled: boolean;
  order: number;
  title: string;
  subtitle?: string;
  description?: string;
  layout: SectionLayout;
  columns: 1 | 2 | 3 | 4;
  items: PortfolioCard[];
  emptyMessage: string;
}

export interface ProfileContent {
  name: string;
  role: string;
  experience: string;
  frontend: string;
  backend: string;
  learning: string;
}

export interface HeroContent {
  title: string;
  greeting: string;
  name: string;
  description: string;
  availability: string;
  focusDescription: string;
  technologies: string[];
  actions: CardAction[];
}

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
}

export interface FooterContent {
  copyright: string;
}

export interface PortfolioData {
  language_id: PortfolioLocale;
  profile: ProfileContent;
  navigation: NavigationItem[];
  hero: HeroContent;
  contact: PortfolioSection;
  footer: FooterContent;
  sections: PortfolioSection[];
}

export interface PortfolioApiResponse {
  data: PortfolioData | null;
  source: "backend";
}

export interface ApiError {
  status: number | string;
  message: string;
  details?: unknown;
}
