
"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import MasterCard from "../common/MasterCard";
import EmptyState from "../common/EmptyState";
import type { PortfolioSection } from "../../features/portfolio/portfolioTypes";


interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface ToastState {
  type: "success" | "error";
  title: string;
  message: string;
}

const initialForm: ContactFormData = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

export default function ContactForm({ section }: { section: PortfolioSection }) {
  const t = useTranslations("Contact");
  const locale = useLocale();

  const [form, setForm] = useState<ContactFormData>(initialForm);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const submitting = useRef(false);
  const idempotencyKey = useRef<string | null>(null);

  // Automatically hide toast after 5 seconds.
  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => {
      setToast(null);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!section.enabled) return null;

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/50 disabled:cursor-not-allowed disabled:opacity-60";

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) return;

    submitting.current = true;
    setLoading(true);
    setToast(null);
    idempotencyKey.current ??= crypto.randomUUID();

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept-Language": locale,
          "Idempotency-Key": idempotencyKey.current,
        },
        body: JSON.stringify(form),
      });
      const result: unknown = await response.json();
      const responseMessage =
        result &&
        typeof result === "object" &&
        "message" in result &&
        typeof result.message === "string"
          ? result.message
          : null;

      if (!response.ok) {
        setToast({
          type: "error",
          title: t("errorTitle"),
          message: responseMessage ?? t("genericError"),
        });
        return;
      }

      setForm({ ...initialForm });
      idempotencyKey.current = null;
      setToast({
        type: "success",
        title: t("thankYou"),
        message: t("success"),
      });
    } catch {
      setToast({
        type: "error",
        title: t("errorTitle"),
        message: t("genericError"),
      });
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      {/* Top-right notification */}
      <div
        className="pointer-events-none fixed right-4 top-4 z-[9999] w-[calc(100%-2rem)] max-w-sm sm:right-6 sm:top-6"
        aria-live="polite"
      >
        {toast && (
          <div
            role={toast.type === "success" ? "status" : "alert"}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-4 shadow-2xl backdrop-blur-xl animate-in slide-in-from-right-5 fade-in duration-300 ${
              toast.type === "success"
                ? "border-green-500/30 bg-[#101a16]/95 text-green-100"
                : "border-red-500/30 bg-[#1c1012]/95 text-red-100"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl ${
                  toast.type === "success"
                    ? "bg-green-500/15 text-green-400"
                    : "bg-red-500/15 text-red-400"
                }`}
              >
                {toast.type === "success" ? "✓" : "!"}
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="font-semibold">
                  {toast.title}
                </h4>

                <p className="mt-1 text-sm leading-6 opacity-80">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label={t("closeNotification")}
                className="shrink-0 text-lg opacity-60 transition hover:opacity-100"
              >
                ×
              </button>
            </div>

            {/* Five-second countdown progress bar */}
            <div
              className={`absolute bottom-0 left-0 h-1 w-full origin-left ${
                toast.type === "success"
                  ? "bg-green-500"
                  : "bg-red-500"
              }`}
              style={{
                animation: "contact-toast-progress 5s linear forwards",
              }}
            />
          </div>
        )}
      </div>

      {/* Toast progress animation */}
      <style jsx global>{`
        @keyframes contact-toast-progress {
          from {
            transform: scaleX(1);
          }
          to {
            transform: scaleX(0);
          }
        }
      `}</style>

      {/* Contact Section */}
      <section
        id="contact"
        className="scroll-mt-24 bg-[var(--background)] px-5 py-24 text-[var(--foreground)] sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">

          {/* Section Heading */}
          <div className="mb-14 text-center">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-violet-400">
              {section.subtitle}
            </p>

            <h2 className="text-3xl font-bold sm:text-4xl md:text-5xl">
              {section.title}
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)] sm:text-base">
              {section.description}
            </p>
          </div>

          <div className="grid gap-10 lg:grid-cols-5">

            {/* Contact Information */}
            <div className="lg:col-span-2">
              {section.items[0] ? <MasterCard variant="contact" card={{ ...section.items[0], metadata: [...(section.items[0].metadata ?? []), { label: t("email"), value: process.env.NEXT_PUBLIC_CONTACT_EMAIL || t("emailNotSet") }] }} /> : <EmptyState message={section.emptyMessage} />}
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-3">
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-7 sm:p-8"
              >
                <div className="grid gap-6 sm:grid-cols-2">

                  {/* Name */}
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-2 block text-sm text-[var(--foreground-secondary)]"
                    >
                      {t("name")}
                    </label>

                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={100}
                      value={form.name}
                      onChange={handleChange}
                      disabled={loading}
                      placeholder={t("namePlaceholder")}
                      className={inputClass}
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-2 block text-sm text-[var(--foreground-secondary)]"
                    >
                      {t("emailAddress")}
                    </label>

                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={form.email}
                      onChange={handleChange}
                      disabled={loading}
                      placeholder={t("emailPlaceholder")}
                      className={inputClass}
                    />
                  </div>

                </div>

                {/* Subject */}
                <div className="mt-6">
                  <label
                    htmlFor="contact-subject"
                    className="mb-2 block text-sm text-[var(--foreground-secondary)]"
                  >
                    {t("subject")}
                  </label>

                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    required
                    maxLength={150}
                    value={form.subject}
                    onChange={handleChange}
                    disabled={loading}
                    placeholder={
                      t("subjectPlaceholder")
                    }
                    className={inputClass}
                  />
                </div>

                {/* Message */}
                <div className="mt-6">
                  <label
                    htmlFor="contact-message"
                    className="mb-2 block text-sm text-[var(--foreground-secondary)]"
                  >
                    {t("message")}
                  </label>

                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={6}
                    value={form.message}
                    onChange={handleChange}
                    disabled={loading}
                    placeholder={
                      t("messagePlaceholder")
                    }
                    className={`${inputClass} resize-y`}
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="mt-7 w-full rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-semibold text-[var(--foreground)] transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? t("sending") : t("send")}
                </button>

              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
