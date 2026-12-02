"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";

const consentStorageKey = "portfolio-analytics-consent";
const visitorStorageKey = "portfolio-analytics-visitor";
const sessionStorageKey = "portfolio-analytics-session";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type Consent = "accepted" | "declined" | null;

function doNotTrackEnabled(): boolean {
  return (
    navigator.doNotTrack === "1" ||
    ("globalPrivacyControl" in navigator &&
      navigator.globalPrivacyControl === true)
  );
}

function storedUuid(storage: Storage, key: string): string {
  const existing = storage.getItem(key);
  if (existing && uuidPattern.test(existing)) return existing;
  const created = crypto.randomUUID();
  storage.setItem(key, created);
  return created;
}

export default function AnalyticsConsentTracker() {
  const t = useTranslations("Analytics");
  const locale = useLocale();
  const pathname = usePathname();
  const [consent, setConsent] = useState<Consent>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [doNotTrack, setDoNotTrack] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const dnt = doNotTrackEnabled();
      setDoNotTrack(dnt);
      if (dnt) {
        try {
          localStorage.removeItem(visitorStorageKey);
          sessionStorage.removeItem(sessionStorageKey);
        } catch {
          // A browser storage restriction does not change the DNT opt-out.
        }
        setConsent("declined");
        setNoticeOpen(true);
        return;
      }

      try {
        const saved = localStorage.getItem(consentStorageKey);
        if (saved === "accepted" || saved === "declined") {
          setConsent(saved);
        } else {
          setNoticeOpen(true);
        }
      } catch {
        setConsent("declined");
        setNoticeOpen(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (consent !== "accepted" || doNotTrack) return;

    try {
      const visitorId = storedUuid(localStorage, visitorStorageKey);
      const sessionId = storedUuid(sessionStorage, sessionStorageKey);
      const eventId = crypto.randomUUID();
      const payload = {
        eventId,
        visitorId,
        sessionId,
        path: pathname,
        pageTitle: document.title.slice(0, 200),
        referrer: document.referrer || undefined,
        language_id: locale,
      };
      void fetch("/api/analytics/page-view", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Analytics-User-Agent": navigator.userAgent.slice(0, 500),
        },
        body: JSON.stringify(payload),
        keepalive: true,
        cache: "no-store",
      }).catch(() => undefined);
    } catch {
      // Analytics is optional and must never affect portfolio navigation.
    }
  }, [consent, doNotTrack, locale, pathname]);

  function chooseConsent(value: Exclude<Consent, null>) {
    if (doNotTrack && value === "accepted") return;
    try {
      localStorage.setItem(consentStorageKey, value);
      if (value === "declined") {
        localStorage.removeItem(visitorStorageKey);
        sessionStorage.removeItem(sessionStorageKey);
      }
    } catch {
      if (value === "accepted") return;
    }
    setConsent(value);
    setNoticeOpen(false);
  }

  return (
    <aside
      className="fixed bottom-4 left-4 z-[10000] max-w-lg"
      aria-label={t("title")}
    >
      {noticeOpen ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--foreground)] shadow-2xl">
          <h2 className="text-sm font-semibold">{t("title")}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            {doNotTrack ? t("disabled") : t("description")}
          </p>
          {!doNotTrack && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => chooseConsent("accepted")}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
              >
                {t("accept")}
              </button>
              <button
                type="button"
                onClick={() => chooseConsent("declined")}
                className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--surface-muted)]"
              >
                {t("decline")}
              </button>
            </div>
          )}
          {doNotTrack && (
            <button
              type="button"
              onClick={() => setNoticeOpen(false)}
              className="mt-4 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--surface-muted)]"
            >
              {t("close")}
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setNoticeOpen(true)}
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--foreground)] shadow-lg hover:bg-[var(--surface-muted)]"
        >
          {t("settings")}
        </button>
      )}
    </aside>
  );
}
