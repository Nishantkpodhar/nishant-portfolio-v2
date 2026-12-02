import assert from "node:assert/strict";
import test from "node:test";

import {
  BackendPortfolioError,
  fetchPortfolioData,
  normalizeBackendBaseUrl,
  parseLanguageId,
} from "./backendPortfolioCore";
import { portfolioLocales, type PortfolioLocale } from "../../features/portfolio/portfolioTypes";
import { getPortfolioViewState } from "../../features/portfolio/portfolioViewState";

const section = (id: string, type = "feature") => ({
  id,
  type,
  enabled: true,
  order: id === "home" ? 0 : 1,
  title: `Test ${id}`,
  subtitle: "Test subtitle",
  description: "Test description",
  layout: "grid",
  columns: 2,
  emptyMessage: `No ${id}`,
});

function createResponses(language_id: PortfolioLocale = "en") {
  const about = {
    language_id,
    slug: "test-about",
    profile: {
      name: "Test Person",
      role: "Test role",
      experience: "1 year",
      frontend: "Test frontend",
      backend: "Test backend",
      learning: "Test learning",
    },
    hero: {
      title: "Test title",
      greeting: "Hello",
      name: "Test Person",
      description: "Test description",
      availability: "Unavailable",
      focusDescription: "Test focus",
      technologies: ["TypeScript"],
      actions: [],
    },
    section: { ...section("about"), items: [] },
  };
  const settings = {
    language_id,
    key: "portfolio-ui",
    navigation: [{ id: "home", label: "Home", href: "#home" }],
    sections: ["home", "about", "skills", "experience", "projects", "contact"].map((id) =>
      section(id, id === "home" ? "profile" : "feature"),
    ),
    contact: {
      ...section("contact", "contact"),
      items: [{
        id: "contact-info",
        type: "contact",
        title: "Test contact",
        links: [{ label: "Email", href: "mailto:test@example.com" }],
      }],
    },
    footer: { copyright: "Test copyright" },
  };

  return {
    about,
    skills: {
      items: [{
        language_id,
        slug: "test-skill",
        order: 0,
        title: "Test skill",
        tags: ["TypeScript"],
      }],
      pagination: { page: 1, limit: 100, total: 1, pages: 1 },
    },
    experiences: {
      items: [{
        language_id,
        slug: "test-experience",
        order: 0,
        title: "Test experience",
        contributions: ["Test contribution"],
      }],
      pagination: { page: 1, limit: 100, total: 1, pages: 1 },
    },
    projects: {
      items: [{
        language_id,
        slug: "test-project",
        order: 0,
        title: "Test project",
        actions: [],
      }],
      pagination: { page: 1, limit: 100, total: 1, pages: 1 },
    },
    settings: {
      items: [settings],
      pagination: { page: 1, limit: 100, total: 1, pages: 1 },
    },
  };
}

function response(data: unknown, status = 200): Response {
  return Response.json({ success: status === 200, message: "Test response", data }, { status });
}

test("requests only public endpoints in the selected locale without caching", async () => {
  for (const locale of portfolioLocales) {
    const fixture = createResponses(locale);
    const requests: Array<{ url: URL; init?: RequestInit }> = [];
    const fetcher = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      requests.push({ url, init });
      const resource = url.pathname.split("/").at(-1) as keyof typeof fixture;
      if (resource === "about") {
        return response({
          ...fixture.about,
          profile: { ...fixture.about.profile, name: locale },
        });
      }
      return response(fixture[resource]);
    };

    const data = await fetchPortfolioData(locale, "http://backend.example.test", fetcher);

    assert.equal(data?.language_id, locale);
    assert.equal(data?.profile.name, locale);
    assert.equal(requests.length, 5);
    assert.deepEqual(
      requests.map(({ url }) => url.pathname.split("/").at(-1)).sort(),
      ["about", "experiences", "projects", "settings", "skills"],
    );
    for (const { url, init } of requests) {
      assert.equal(url.pathname.startsWith("/api/v1/public/"), true);
      assert.equal(url.searchParams.get("language_id"), locale);
      assert.equal(init?.cache, "no-store");
      if (!url.pathname.endsWith("/about")) {
        assert.equal(url.searchParams.get("page"), "1");
        assert.equal(url.searchParams.get("limit"), "100");
      }
    }
  }
});

test("composes published public resources into the existing portfolio sections", async () => {
  const fixture = createResponses("fr");
  const fetcher = async (input: RequestInfo | URL) => {
    const resource = new URL(String(input)).pathname.split("/").at(-1) as keyof typeof fixture;
    return response(fixture[resource]);
  };

  const data = await fetchPortfolioData("fr", undefined, fetcher);

  assert.equal(data?.profile.name, "Test Person");
  assert.equal(data?.sections.find(({ id }) => id === "home")?.enabled, true);
  assert.equal(data?.sections.find(({ id }) => id === "skills")?.items[0]?.id, "test-skill");
  assert.equal(data?.sections.find(({ id }) => id === "experience")?.items[0]?.type, "experience");
  assert.equal(data?.sections.find(({ id }) => id === "projects")?.items[0]?.id, "test-project");
  assert.equal(data?.contact.items[0]?.links?.[0]?.href, "mailto:test@example.com");
  assert.equal(getPortfolioViewState(data, false, false), "content");
});

test("preserves empty section states and returns no portfolio when required published base records are absent", async () => {
  const fixture = createResponses("en");
  fixture.skills.items = [];
  fixture.skills.pagination = { page: 1, limit: 100, total: 0, pages: 0 };
  const fetcher = async (input: RequestInfo | URL) => {
    const resource = new URL(String(input)).pathname.split("/").at(-1) as keyof typeof fixture;
    return response(fixture[resource]);
  };

  const data = await fetchPortfolioData("en", undefined, fetcher);
  assert.deepEqual(data?.sections.find(({ id }) => id === "skills")?.items, []);

  const missingAboutFetcher = async (input: RequestInfo | URL) => {
    const resource = new URL(String(input)).pathname.split("/").at(-1) as keyof typeof fixture;
    return response(resource === "about" ? null : fixture[resource]);
  };
  assert.equal(await fetchPortfolioData("en", undefined, missingAboutFetcher), null);

  const missingSettingsFetcher = async (input: RequestInfo | URL) => {
    const resource = new URL(String(input)).pathname.split("/").at(-1) as keyof typeof fixture;
    return response(resource === "settings"
      ? { items: [], pagination: { page: 1, limit: 100, total: 0, pages: 0 } }
      : fixture[resource]);
  };
  assert.equal(await fetchPortfolioData("en", undefined, missingSettingsFetcher), null);
});

test("rejects lifecycle metadata and malformed backend response shapes", async () => {
  const fixture = createResponses("en");
  const fetcher = async (input: RequestInfo | URL) => {
    const resource = new URL(String(input)).pathname.split("/").at(-1) as keyof typeof fixture;
    if (resource === "skills") {
      return response({
        ...fixture.skills,
        items: [{ ...fixture.skills.items[0], status: "draft" }],
      });
    }
    return response(fixture[resource]);
  };

  await assert.rejects(
    fetchPortfolioData("en", undefined, fetcher),
    (error: unknown) => error instanceof BackendPortfolioError && error.code === "INVALID_RESPONSE",
  );

  await assert.rejects(
    fetchPortfolioData("en", undefined, async () => response({ items: "invalid" })),
    (error: unknown) => error instanceof BackendPortfolioError && error.statusCode === 502,
  );
});

test("surfaces backend unavailability without substituting local content", async () => {
  await assert.rejects(
    fetchPortfolioData("en", undefined, async () => {
      throw new TypeError("connection refused");
    }),
    (error: unknown) =>
      error instanceof BackendPortfolioError &&
      error.code === "NETWORK_ERROR" &&
      error.statusCode === 503,
  );
});

test("validates the server-only backend URL and locale contract", () => {
  assert.equal(normalizeBackendBaseUrl(undefined), "http://localhost:4000");
  assert.equal(normalizeBackendBaseUrl("https://backend.example.test/"), "https://backend.example.test");
  assert.throws(() => normalizeBackendBaseUrl("https://user:secret@backend.example.test"));
  assert.throws(() => normalizeBackendBaseUrl("http://backend.example.test", true));
  assert.equal(
    normalizeBackendBaseUrl("https://backend.example.test", true),
    "https://backend.example.test",
  );
  assert.equal(parseLanguageId(null), "en");
  for (const locale of portfolioLocales) {
    assert.equal(parseLanguageId(locale), locale satisfies PortfolioLocale);
  }
  assert.equal(parseLanguageId("invalid"), undefined);
});
