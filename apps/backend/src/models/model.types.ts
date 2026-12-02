import type { Types } from "mongoose";

export const portfolioLocales = ["en", "hi", "de", "fr", "es"] as const;
export type PortfolioLocale = (typeof portfolioLocales)[number];
export interface LanguageTranslation {
  language_id: PortfolioLocale;
}
export type Translations<T> = Array<T & LanguageTranslation>;

export const contentStatuses = ["draft", "published", "archived"] as const;
export type ContentStatus = (typeof contentStatuses)[number];

export interface PublicationFields {
  status: ContentStatus;
  publishedAt?: Date;
  archivedAt?: Date;
  publishedBy?: Types.ObjectId;
  pendingChanges?: Record<string, unknown>;
}

export interface TimestampFields {
  createdAt?: Date;
  updatedAt?: Date;
}

export const cardTypes = [
  "default",
  "profile",
  "skill",
  "experience",
  "project",
  "contact",
  "statistics",
  "feature",
] as const;

export type CardType = (typeof cardTypes)[number];

export interface PortfolioAction {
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
  type: CardType;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  icon?: string;
  badge?: string;
  tags?: string[];
  metadata?: CardMetadata[];
  actions?: PortfolioAction[];
  links?: PortfolioAction[];
  contributions?: string[];
}

export interface PortfolioSection {
  id: string;
  type: CardType;
  enabled: boolean;
  order: number;
  title: string;
  subtitle?: string;
  description?: string;
  layout: "grid" | "list" | "feature";
  columns: number;
  items: PortfolioCard[];
  emptyMessage: string;
}

export type SectionConfiguration = Omit<PortfolioSection, "items">;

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
  actions: PortfolioAction[];
}

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
}

export interface FooterContent {
  copyright: string;
}
