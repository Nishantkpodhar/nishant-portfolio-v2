import {
  portfolioLocales,
  type CardAction,
  type CardMetadata,
  type CardVariant,
  type FooterContent,
  type HeroContent,
  type NavigationItem,
  type PortfolioCard,
  type PortfolioData,
  type PortfolioLocale,
  type PortfolioSection,
  type ProfileContent,
  type SectionLayout,
} from "../../features/portfolio/portfolioTypes";

type JsonRecord = Record<string, unknown>;
type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
type BackendErrorCode =
  | "INVALID_BASE_URL"
  | "NETWORK_ERROR"
  | "UPSTREAM_ERROR"
  | "INVALID_RESPONSE";

interface SectionConfiguration {
  id: string;
  type: CardVariant;
  enabled: boolean;
  order: number;
  title: string;
  subtitle?: string;
  description?: string;
  layout: SectionLayout;
  columns: 1 | 2 | 3 | 4;
  emptyMessage: string;
}

interface BackendAbout {
  language_id: PortfolioLocale;
  slug: string;
  profile: ProfileContent;
  hero: HeroContent;
  section: PortfolioSection;
}

interface BackendCardContent {
  language_id: PortfolioLocale;
  slug: string;
  order: number;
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

interface BackendSettings {
  language_id: PortfolioLocale;
  key: string;
  navigation: NavigationItem[];
  sections: SectionConfiguration[];
  contact: PortfolioSection;
  footer: FooterContent;
}

export class BackendPortfolioError extends Error {
  constructor(
    readonly code: BackendErrorCode,
    readonly statusCode: 502 | 503,
  ) {
    super(code);
    this.name = "BackendPortfolioError";
  }
}

export function parseLanguageId(value: string | null): PortfolioLocale | undefined {
  if (value === null) return "en";
  return portfolioLocales.find((locale) => locale === value);
}

export function normalizeBackendBaseUrl(value?: string, requireHttps = false): string {
  const configured = value?.trim() || "http://localhost:4000";

  try {
    const url = new URL(configured);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (requireHttps && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      throw new Error("Invalid backend URL");
    }

    return url.origin;
  } catch {
    throw new BackendPortfolioError("INVALID_BASE_URL", 503);
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasNoPrivateMetadata(value: JsonRecord): boolean {
  return ![
    "_id",
    "__v",
    "status",
    "publishedAt",
    "archivedAt",
    "publishedBy",
    "pendingChanges",
  ].some((key) => key in value);
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === "string";
}

function isStringArray(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every((item) => typeof item === "string"));
}

function isCardVariant(value: unknown): value is CardVariant {
  return [
    "default",
    "profile",
    "skill",
    "experience",
    "project",
    "contact",
    "statistics",
    "feature",
  ].includes(value as string);
}

function isAction(value: unknown): value is CardAction {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    typeof value.label === "string" &&
    typeof value.href === "string" &&
    (value.external === undefined || typeof value.external === "boolean")
  );
}

function isMetadata(value: unknown): value is CardMetadata {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    typeof value.label === "string" &&
    typeof value.value === "string"
  );
}

function hasValidCardFields(value: JsonRecord): boolean {
  return (
    typeof value.title === "string" &&
    isOptionalString(value.subtitle) &&
    isOptionalString(value.description) &&
    isOptionalString(value.image) &&
    isOptionalString(value.imageAlt) &&
    isOptionalString(value.icon) &&
    isOptionalString(value.badge) &&
    isStringArray(value.tags) &&
    (value.metadata === undefined || (Array.isArray(value.metadata) && value.metadata.every(isMetadata))) &&
    (value.actions === undefined || (Array.isArray(value.actions) && value.actions.every(isAction))) &&
    (value.links === undefined || (Array.isArray(value.links) && value.links.every(isAction))) &&
    isStringArray(value.contributions)
  );
}

function isPortfolioCard(value: unknown): value is PortfolioCard {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    typeof value.id === "string" &&
    isCardVariant(value.type) &&
    hasValidCardFields(value)
  );
}

function isPortfolioSection(value: unknown): value is PortfolioSection {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    typeof value.id === "string" &&
    isCardVariant(value.type) &&
    typeof value.enabled === "boolean" &&
    Number.isInteger(value.order) &&
    typeof value.title === "string" &&
    isOptionalString(value.subtitle) &&
    isOptionalString(value.description) &&
    ["grid", "list", "feature"].includes(value.layout as string) &&
    Number.isInteger(value.columns) &&
    Number(value.columns) >= 1 &&
    Number(value.columns) <= 4 &&
    Array.isArray(value.items) &&
    value.items.every(isPortfolioCard) &&
    typeof value.emptyMessage === "string"
  );
}

function isSectionConfiguration(value: unknown): value is SectionConfiguration {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    typeof value.id === "string" &&
    isCardVariant(value.type) &&
    typeof value.enabled === "boolean" &&
    Number.isInteger(value.order) &&
    typeof value.title === "string" &&
    isOptionalString(value.subtitle) &&
    isOptionalString(value.description) &&
    ["grid", "list", "feature"].includes(value.layout as string) &&
    Number.isInteger(value.columns) &&
    Number(value.columns) >= 1 &&
    Number(value.columns) <= 4 &&
    typeof value.emptyMessage === "string"
  );
}

function isProfile(value: unknown): value is ProfileContent {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    ["name", "role", "experience", "frontend", "backend", "learning"].every(
      (key) => typeof value[key] === "string",
    )
  );
}

function isHero(value: unknown): value is HeroContent {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    ["title", "greeting", "name", "description", "availability", "focusDescription"].every(
      (key) => typeof value[key] === "string",
    ) &&
    Array.isArray(value.technologies) &&
    value.technologies.every((technology) => typeof technology === "string") &&
    Array.isArray(value.actions) &&
    value.actions.every(isAction)
  );
}

function isNavigationItem(value: unknown): value is NavigationItem {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    typeof value.href === "string"
  );
}

function isAbout(value: unknown, language_id: PortfolioLocale): value is BackendAbout | null {
  if (value === null) return true;
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    value.language_id === language_id &&
    typeof value.slug === "string" &&
    isProfile(value.profile) &&
    isHero(value.hero) &&
    isPortfolioSection(value.section)
  );
}

function isBackendCardContent(value: unknown, language_id: PortfolioLocale): value is BackendCardContent {
  return (
    isRecord(value) &&
    hasNoPrivateMetadata(value) &&
    value.language_id === language_id &&
    typeof value.slug === "string" &&
    Number.isInteger(value.order) &&
    hasValidCardFields(value)
  );
}

function isPagination(value: unknown): boolean {
  return (
    isRecord(value) &&
    ["page", "limit", "total", "pages"].every(
      (key) => Number.isInteger(value[key]) && Number(value[key]) >= 0,
    )
  );
}

function isPaginatedData<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is { items: T[]; pagination: JsonRecord } {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isItem) &&
    isPagination(value.pagination)
  );
}

function isSettings(
  value: unknown,
  language_id: PortfolioLocale,
): value is { items: BackendSettings[]; pagination: JsonRecord } {
  return isPaginatedData(value, (item): item is BackendSettings =>
    isRecord(item) &&
    hasNoPrivateMetadata(item) &&
    item.language_id === language_id &&
    typeof item.key === "string" &&
    Array.isArray(item.navigation) &&
    item.navigation.every(isNavigationItem) &&
    Array.isArray(item.sections) &&
    item.sections.every(isSectionConfiguration) &&
    isPortfolioSection(item.contact) &&
    isRecord(item.footer) &&
    hasNoPrivateMetadata(item.footer) &&
    typeof item.footer.copyright === "string",
  );
}

function toCard(item: BackendCardContent, type: CardVariant): PortfolioCard {
  return {
    id: item.slug,
    type,
    title: item.title,
    subtitle: item.subtitle,
    description: item.description,
    image: item.image,
    imageAlt: item.imageAlt,
    icon: item.icon,
    badge: item.badge,
    tags: item.tags,
    metadata: item.metadata,
    actions: item.actions,
    links: item.links,
    contributions: item.contributions,
  };
}

function withConfiguration(
  configuration: SectionConfiguration,
  items: PortfolioCard[],
  content?: PortfolioSection,
): PortfolioSection {
  return {
    id: configuration.id,
    type: configuration.type,
    enabled: configuration.enabled,
    order: configuration.order,
    title: content?.title ?? configuration.title,
    subtitle: content?.subtitle ?? configuration.subtitle,
    description: content?.description ?? configuration.description,
    layout: configuration.layout,
    columns: configuration.columns,
    items,
    emptyMessage: content?.emptyMessage ?? configuration.emptyMessage,
  };
}

async function getApiData<T>(
  baseUrl: string,
  path: string,
  language_id: PortfolioLocale,
  isData: (value: unknown) => value is T,
  fetcher: Fetcher,
): Promise<T> {
  const query = new URLSearchParams({ language_id });
  if (path !== "about") {
    query.set("page", "1");
    query.set("limit", "100");
  }

  let response: Response;
  try {
    response = await fetcher(`${baseUrl}/api/v1/public/${path}?${query}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new BackendPortfolioError("NETWORK_ERROR", 503);
  }

  if (!response.ok) {
    throw new BackendPortfolioError(
      "UPSTREAM_ERROR",
      response.status === 503 ? 503 : 502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new BackendPortfolioError("INVALID_RESPONSE", 502);
  }

  if (!isRecord(payload) || payload.success !== true || !isData(payload.data)) {
    throw new BackendPortfolioError("INVALID_RESPONSE", 502);
  }

  return payload.data;
}

export async function fetchPortfolioData(
  language_id: PortfolioLocale,
  backendBaseUrl: string | undefined,
  fetcher: Fetcher = fetch,
): Promise<PortfolioData | null> {
  const baseUrl = normalizeBackendBaseUrl(
    backendBaseUrl,
    process.env.NODE_ENV === "production",
  );
  const [about, skills, experiences, projects, settings] = await Promise.all([
    getApiData(baseUrl, "about", language_id, (value): value is BackendAbout | null =>
      isAbout(value, language_id),
    fetcher),
    getApiData(baseUrl, "skills", language_id, (value): value is { items: BackendCardContent[]; pagination: JsonRecord } =>
      isPaginatedData(value, (item): item is BackendCardContent =>
        isBackendCardContent(item, language_id),
      ),
    fetcher),
    getApiData(baseUrl, "experiences", language_id, (value): value is { items: BackendCardContent[]; pagination: JsonRecord } =>
      isPaginatedData(value, (item): item is BackendCardContent =>
        isBackendCardContent(item, language_id),
      ),
    fetcher),
    getApiData(baseUrl, "projects", language_id, (value): value is { items: BackendCardContent[]; pagination: JsonRecord } =>
      isPaginatedData(value, (item): item is BackendCardContent =>
        isBackendCardContent(item, language_id),
      ),
    fetcher),
    getApiData(baseUrl, "settings", language_id, (value): value is { items: BackendSettings[]; pagination: JsonRecord } =>
      isSettings(value, language_id),
    fetcher),
  ]);

  const setting = settings.items.find((item) => item.key === "portfolio-ui");
  if (!about || !setting) return null;

  const skillsCards = skills.items.map((item) => toCard(item, "skill"));
  const experienceCards = experiences.items.map((item) => toCard(item, "experience"));
  const projectCards = projects.items.map((item) => toCard(item, "project"));
  const sections = setting.sections.map((configuration) => {
    switch (configuration.id) {
      case "about":
        return withConfiguration(configuration, about.section.items, about.section);
      case "skills":
        return withConfiguration(configuration, skillsCards);
      case "experience":
        return withConfiguration(configuration, experienceCards);
      case "projects":
        return withConfiguration(configuration, projectCards);
      case "contact":
        return withConfiguration(configuration, setting.contact.items, setting.contact);
      default:
        return withConfiguration(configuration, []);
    }
  });
  const contactConfiguration = setting.sections.find(({ id }) => id === "contact");
  const contact = contactConfiguration
    ? withConfiguration(contactConfiguration, setting.contact.items, setting.contact)
    : setting.contact;

  return {
    language_id,
    profile: about.profile,
    navigation: setting.navigation,
    hero: about.hero,
    contact,
    footer: setting.footer,
    sections,
  };
}
