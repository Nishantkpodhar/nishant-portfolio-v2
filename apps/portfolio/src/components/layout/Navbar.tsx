"use client";

import { useEffect, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Check, Code2, Globe2, Menu, Moon, Sun, X } from "lucide-react";
import { Link, usePathname, useRouter } from "../../i18n/navigation";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setTheme } from "../../features/theme/themeSlice";
import { setActiveSectionId } from "../../features/portfolio/portfolioSlice";

const languages = [
  { code: "en", name: "English", flag: "🇬🇧" },
  { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "es", name: "Español", flag: "🇪🇸" },
] as const;
const navigation = ["home", "about", "skills", "experience", "projects", "contact"] as const;
const storageKey = "nishant-portfolio-theme";

interface NavbarProps {
  name?: string;
  navigation?: Array<{ id: string; label: string; href: string }>;
  role?: string;
}

export default function Navbar({ name = "Nishant Kumar", navigation: navItems, role }: NavbarProps) {
  const t = useTranslations("Navbar");
  const locale = useLocale();
  const path = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.theme.mode);
  const activeSectionId = useAppSelector((state) => state.portfolioUi.activeSectionId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (event.target instanceof Element && !event.target.closest("[data-language-picker]")) setLanguageOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const selected = languages.find((language) => language.code === locale) ?? languages[0];
  const selectLanguage = (code: string) => {
    setLanguageOpen(false);
    setMenuOpen(false);
    const destination = `${path}${window.location.search}${window.location.hash}`;
    startTransition(() => router.replace(destination, { locale: code }));
  };
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    dispatch(setTheme(next));
    localStorage.setItem(storageKey, next);
  };
  const languageMenu = () => (
    <div className="relative" data-language-picker>
      <button type="button" aria-label={t("chooseLanguage")} aria-haspopup="menu" aria-expanded={languageOpen}
        onClick={() => setLanguageOpen((open) => !open)} onKeyDown={(event) => {
          if (event.key === "Escape") setLanguageOpen(false);
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setLanguageOpen(true);
            const container = event.currentTarget.parentElement;
            window.requestAnimationFrame(() => container?.querySelector<HTMLButtonElement>("ul button")?.focus());
          }
        }}
        className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground-secondary)] transition hover:border-violet-500 hover:text-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
        <Globe2 size={17} aria-hidden="true" /><span className="max-[400px]:sr-only">{selected.flag} {selected.name}</span>
      </button>
      {languageOpen && <ul role="menu" aria-label={t("chooseLanguage")} onKeyDown={(event) => {
        if (event.key === "Escape") { setLanguageOpen(false); return; }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        const options = Array.from(event.currentTarget.querySelectorAll("button"));
        const current = options.indexOf(document.activeElement as HTMLButtonElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        options[(current + step + options.length) % options.length]?.focus();
      }} className="absolute right-0 z-[60] mt-2 w-48 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xl">
        {languages.map((language) => <li key={language.code}>
          <button type="button" role="menuitemradio" aria-checked={locale === language.code} disabled={pending} onClick={() => selectLanguage(language.code)}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${locale === language.code ? "text-violet-500" : "text-[var(--foreground)]"}`}>
            <span aria-hidden="true">{language.flag}</span><span className="flex-1">{language.name}</span>{locale === language.code && <Check size={16} aria-hidden="true" />}
          </button>
        </li>)}
      </ul>}
    </div>
  );

  return <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-xl">
    <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-5 md:px-8" aria-label={t("mainNavigation")}>
      <Link href="/" className="flex min-w-0 items-center gap-3" onClick={() => setMenuOpen(false)}>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500 text-black"><Code2 size={23} aria-hidden="true" /></span>
        <span className="min-w-0 leading-tight"><span className="block truncate text-base font-bold text-[var(--foreground)] sm:text-lg">{name}</span><span className="block truncate text-xs text-[var(--muted)]">{role ?? t("role")}</span></span>
      </Link>
      <div className="hidden items-center gap-6 xl:flex">{(navItems ?? navigation.map((key) => ({id:key,label:t(key),href:`#${key}`}))).map((item) => <a key={item.id} href={item.href} aria-current={activeSectionId === item.id ? "location" : undefined} onClick={() => dispatch(setActiveSectionId(item.id))} className={`text-sm font-medium transition hover:text-violet-500 ${activeSectionId === item.id ? "text-violet-500" : "text-[var(--muted)]"}`}>{item.label}</a>)}</div>
      <div className="hidden items-center gap-3 xl:flex">{languageMenu()}
        <button type="button" onClick={toggleTheme} aria-label={t("toggleTheme")} className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--foreground-secondary)] hover:border-violet-500 hover:text-violet-500">{theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}</button>
        <a href="#contact" className="flex items-center gap-2 rounded-lg bg-violet-500 px-5 py-3 text-sm font-semibold text-black hover:bg-violet-400">{t("hireMe")}<ArrowUpRight size={17} /></a>
      </div>
      <div className="flex items-center gap-2 xl:hidden">{languageMenu()}
        <button type="button" onClick={toggleTheme} aria-label={t("toggleTheme")} className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--foreground-secondary)]">{theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}</button>
        <button type="button" onClick={() => setMenuOpen((open) => !open)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--foreground)]" aria-label={t("toggleNavigation")} aria-expanded={menuOpen}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
    </nav>
    {menuOpen && <div className="border-t border-[var(--border)] bg-[var(--background)] px-5 py-5 xl:hidden"><div className="flex flex-col gap-1">{(navItems ?? navigation.map((key) => ({id:key,label:t(key),href:`#${key}`}))).map((item) => <a key={item.id} href={item.href} onClick={() => { dispatch(setActiveSectionId(item.id)); setMenuOpen(false); }} className="rounded-lg px-4 py-3 text-sm text-[var(--foreground-secondary)] hover:bg-violet-500/10">{item.label}</a>)}<a href="#contact" onClick={() => { dispatch(setActiveSectionId("contact")); setMenuOpen(false); }} className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-violet-500 px-5 py-3 font-semibold text-black">{t("hireMe")}<ArrowUpRight size={18} /></a></div></div>}
  </header>;
}
