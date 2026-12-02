"use client";

import { AlertCircle, Image as ImageIcon, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ZodError } from "zod";

import {
  localeLabels,
  portfolioLocales,
  type AdminRecord,
  type AdminResource,
  type PortfolioLocale,
} from "@/lib/adminTypes";
import { validateContentPayload } from "@/lib/forms/contentValidation";

import { MediaPickerDialog } from "./MediaPickerDialog";

type FieldKind = "text" | "textarea" | "lines" | "json";
interface FieldDefinition {
  key: string;
  label: string;
  kind?: FieldKind;
  hint?: string;
}

const localizedFields: Partial<Record<AdminResource, FieldDefinition[]>> = {
  skills: [
    { key: "title", label: "Skill name" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "icon", label: "Icon name or URL" },
    { key: "tags", label: "Tags", kind: "lines", hint: "One tag per line." },
  ],
  experiences: [
    { key: "title", label: "Company" },
    { key: "subtitle", label: "Role" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "metadata", label: "Dates and metadata", kind: "json", hint: 'JSON array of { "label", "value" } items.' },
    { key: "tags", label: "Tags", kind: "lines", hint: "One tag per line." },
    { key: "contributions", label: "Contributions", kind: "lines", hint: "One contribution per line." },
  ],
  projects: [
    { key: "title", label: "Project title" },
    { key: "subtitle", label: "Subtitle" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "image", label: "Image URL" },
    { key: "imageAlt", label: "Image alternative text" },
    { key: "icon", label: "Icon name" },
    { key: "badge", label: "Badge" },
    { key: "tags", label: "Technology stack / tags", kind: "lines", hint: "One item per line." },
    { key: "metadata", label: "Metadata", kind: "json", hint: 'JSON array of { "label", "value" } items.' },
    { key: "actions", label: "Actions", kind: "json", hint: 'JSON array of { "label", "href", "external?" } items.' },
    { key: "links", label: "Links", kind: "json", hint: 'JSON array of { "label", "href", "external?" } items.' },
    { key: "contributions", label: "Contributions", kind: "lines", hint: "One contribution per line." },
  ],
  about: [
    { key: "profile", label: "Profile content", kind: "json", hint: "Required profile fields as JSON." },
    { key: "hero", label: "Hero content", kind: "json", hint: "Required hero fields and actions as JSON." },
    { key: "section", label: "About section", kind: "json", hint: "Section configuration and cards as JSON." },
  ],
  settings: [
    { key: "navigation", label: "Navigation", kind: "json", hint: "JSON array of navigation items." },
    { key: "sections", label: "Section configuration", kind: "json", hint: "JSON array of section configurations." },
    { key: "contact", label: "Contact section", kind: "json", hint: "Full contact section configuration as JSON." },
    { key: "footer", label: "Footer", kind: "json", hint: 'JSON object containing "copyright".' },
  ],
  media: [{ key: "altText", label: "Alternative text" }],
};

const resourceNouns: Record<AdminResource, string> = {
  about: "About",
  skills: "skill",
  experiences: "experience",
  projects: "project",
  messages: "message",
  settings: "setting",
  media: "media metadata",
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getSourceRecord(record: AdminRecord | null): Record<string, unknown> {
  if (!record) return {};
  const pending = record.pendingChanges;
  return pending ? { ...record, ...pending } : { ...record };
}

function formatJson(value: unknown, fallback: unknown): string {
  return JSON.stringify(value ?? fallback, null, 2);
}

function initialCommon(resource: AdminResource, record: AdminRecord | null): Record<string, string> {
  const source = getSourceRecord(record);
  if (resource === "about" || resource === "skills" || resource === "experiences" || resource === "projects") {
    return { slug: String(source.slug ?? ""), order: String(source.order ?? 0) };
  }
  if (resource === "settings") return { key: String(source.key ?? "portfolio-ui") };
  if (resource === "media") {
    return {
      filename: String(source.filename ?? ""),
      url: String(source.url ?? ""),
      mimeType: String(source.mimeType ?? ""),
      sizeBytes: String(source.sizeBytes ?? ""),
      width: source.width === undefined ? "" : String(source.width),
      height: source.height === undefined ? "" : String(source.height),
    };
  }
  return {
    name: String(source.name ?? ""),
    email: String(source.email ?? ""),
    subject: String(source.subject ?? ""),
    message: String(source.message ?? ""),
    language_id: String(source.language_id ?? "en"),
    status: String(source.status ?? "unread"),
  };
}

function aboutDefaults() {
  return {
    profile: { name: "", role: "", experience: "", frontend: "", backend: "", learning: "" },
    hero: {
      title: "",
      greeting: "",
      name: "",
      description: "",
      availability: "",
      focusDescription: "",
      technologies: [],
      actions: [],
    },
    section: {
      id: "about",
      type: "feature",
      enabled: true,
      order: 0,
      title: "",
      layout: "feature",
      columns: 1,
      items: [],
      emptyMessage: "",
    },
  };
}

function settingsDefaults() {
  return {
    navigation: [],
    sections: [],
    contact: {
      id: "contact",
      type: "contact",
      enabled: true,
      order: 0,
      title: "",
      layout: "feature",
      columns: 1,
      items: [],
      emptyMessage: "",
    },
    footer: { copyright: "" },
  };
}

function initialLocalized(resource: AdminResource, record: AdminRecord | null) {
  const source = getSourceRecord(record);
  return Object.fromEntries(portfolioLocales.map((locale) => {
    const rawTranslation = Array.isArray(source.translations)
      ? source.translations.find(
          (translation) => isObject(translation) && translation.language_id === locale,
        )
      : undefined;
    const translation = isObject(rawTranslation) ? rawTranslation : {};
    const rawAltText = Array.isArray(source.altText)
      ? source.altText.find(
          (translation) => isObject(translation) && translation.language_id === locale,
        )
      : undefined;
    const altText = isObject(rawAltText)
      ? String(rawAltText.altText ?? "")
      : "";
    const fields = localizedFields[resource] ?? [];
    const values: Record<string, string> = {};

    for (const field of fields) {
      if (resource === "about" && !isObject(translation.profile) && !record) {
        const defaults = aboutDefaults();
        for (const key of ["profile", "hero", "section"]) {
          values[key] = formatJson(defaults[key as keyof typeof defaults], {});
        }
        break;
      }
      if (resource === "settings" && !isObject(translation.navigation) && !record) {
        const defaults = settingsDefaults();
        for (const key of ["navigation", "sections", "contact", "footer"]) {
          values[key] = formatJson(defaults[key as keyof typeof defaults], {});
        }
        break;
      }
      const current = resource === "media" ? altText : translation[field.key];
      if (field.kind === "lines") {
        values[field.key] = Array.isArray(current) ? current.join("\n") : "";
      } else if (field.kind === "json") {
        const defaultValue = field.key === "metadata" || field.key === "actions" || field.key === "links" ||
          field.key === "tags" || field.key === "contributions" || field.key === "technologies"
          ? []
          : {};
        values[field.key] = formatJson(current, defaultValue);
      } else {
        values[field.key] = typeof current === "string" ? current : "";
      }
    }

    return [locale, values];
  })) as Record<PortfolioLocale, Record<string, string>>;
}

function parseJsonField(value: string, label: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new Error(`${label} must contain valid JSON.`);
  }
}

function getAboutCardCount(sectionValue: string): number {
  try {
    const section: unknown = JSON.parse(sectionValue);
    return isObject(section) && Array.isArray(section.items) ? section.items.length : 0;
  } catch {
    return 0;
  }
}

function toPayload(
  resource: AdminResource,
  common: Record<string, string>,
  localized: Record<PortfolioLocale, Record<string, string>>,
): Record<string, unknown> {
  if (resource === "messages") {
    return {
      name: common.name,
      email: common.email,
      subject: common.subject,
      message: common.message,
      language_id: common.language_id,
      status: common.status,
    };
  }
  if (resource === "media") {
    const payload: Record<string, unknown> = {
      filename: common.filename,
      url: common.url,
      mimeType: common.mimeType,
      sizeBytes: Number(common.sizeBytes),
      altText: portfolioLocales.map((language_id) => ({
        language_id,
        altText: localized[language_id].altText,
      })),
    };
    if (common.width) payload.width = Number(common.width);
    if (common.height) payload.height = Number(common.height);
    return payload;
  }

  const translations = portfolioLocales.map((language_id) => {
    const values = localized[language_id];
    if (resource === "about") {
      return {
        language_id,
        profile: parseJsonField(values.profile, "Profile content"),
        hero: parseJsonField(values.hero, "Hero content"),
        section: parseJsonField(values.section, "About section"),
      };
    }
    if (resource === "settings") {
      return {
        language_id,
        navigation: parseJsonField(values.navigation, "Navigation"),
        sections: parseJsonField(values.sections, "Section configuration"),
        contact: parseJsonField(values.contact, "Contact section"),
        footer: parseJsonField(values.footer, "Footer"),
      };
    }

    const fields = localizedFields[resource] ?? [];
    const translation: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.kind === "lines") {
        translation[field.key] = values[field.key].split("\n").map((item) => item.trim()).filter(Boolean);
      } else if (field.kind === "json") {
        translation[field.key] = parseJsonField(values[field.key], field.label);
      } else if (values[field.key] !== "") {
        translation[field.key] = values[field.key];
      }
    }
    return { language_id, ...translation };
  });

  if (resource === "about") return { slug: common.slug, translations };
  if (resource === "settings") return { key: "portfolio-ui", translations };
  return { slug: common.slug, order: Number(common.order), translations };
}

function InputField({
  field,
  value,
  onChange,
  error,
}: {
  field: FieldDefinition;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const id = `field-${field.key}`;
  const multiline = field.kind === "textarea" || field.kind === "lines" || field.kind === "json";
  return (
    <label className="form-field" htmlFor={id}>
      <span className="form-label">{field.label}</span>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={field.kind === "json" ? 9 : 4}
          spellCheck={field.kind !== "json"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      ) : (
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      )}
      {field.hint && <span className="field-hint">{field.hint}</span>}
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}

export function ContentEditor({
  resource,
  record,
  onClose,
  onSave,
}: {
  resource: AdminResource;
  record: AdminRecord | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [common, setCommon] = useState(() => initialCommon(resource, record));
  const [localized, setLocalized] = useState<Record<PortfolioLocale, Record<string, string>>>(
    () => initialLocalized(resource, record),
  );
  const [activeLanguageId, setActiveLanguageId] = useState<PortfolioLocale>("en");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [aboutCardIndex, setAboutCardIndex] = useState("0");
  const [mediaPickerError, setMediaPickerError] = useState("");
  const fields = localizedFields[resource] ?? [];
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    dialogRef.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, saving]);

  function trapFocus(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])',
      ),
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    try {
      const payload = validateContentPayload(resource, toPayload(resource, common, localized));
      setSaving(true);
      await onSave(payload);
      onClose();
    } catch (submitError) {
      if (submitError instanceof ZodError) {
        const firstErrors: Record<string, string> = {};
        for (const issue of submitError.issues) {
          const [root, index, ...nestedPath] = issue.path;
          const path =
            root === "translations" && typeof index === "number"
              ? `translations.${portfolioLocales[index] ?? index}.${nestedPath.join(".")}`
              : issue.path.join(".");
          firstErrors[path] ??= issue.message;
        }
        setFieldErrors(firstErrors);
        setError("Check the required fields in every language before saving.");
      } else {
        setError(submitError instanceof Error ? submitError.message : "The record could not be saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  function commonField(key: string, label: string, options?: { type?: string; hint?: string; readOnly?: boolean }) {
    const id = `common-${key}`;
    return (
      <label className="form-field" htmlFor={id} key={key}>
        <span className="form-label">{label}</span>
        <input
          id={id}
          type={options?.type ?? "text"}
          value={common[key] ?? ""}
          readOnly={options?.readOnly}
          onChange={(event) => setCommon((current) => ({ ...current, [key]: event.target.value }))}
        />
        {options?.hint && <span className="field-hint">{options.hint}</span>}
        {fieldErrors[key] && <span className="field-error">{fieldErrors[key]}</span>}
      </label>
    );
  }

  function applySelectedMedia(media: AdminRecord) {
    if (!media.url) {
      setMediaPickerError("The selected media record has no URL.");
      return;
    }
    if (resource === "projects") {
      setLocalized((current) => ({
        ...current,
        [activeLanguageId]: {
        ...current[activeLanguageId],
          image: media.url!,
        ...(media.altText?.find((translation) => translation.language_id === activeLanguageId)?.altText
          ? { imageAlt: media.altText.find((translation) => translation.language_id === activeLanguageId)?.altText }
            : {}),
        },
      }));
      setMediaPickerOpen(false);
      setMediaPickerError("");
      return;
    }
    if (resource !== "about") return;

    try {
      const section = parseJsonField(localized[activeLanguageId].section, "About section");
      if (!isObject(section) || !Array.isArray(section.items)) {
        throw new Error("Add card items to the About section before selecting an image.");
      }
      const cardIndex = Number(aboutCardIndex);
      const card = section.items[cardIndex];
      if (!isObject(card)) throw new Error("The selected card is invalid.");
      const items = section.items.map((item, index) =>
        index === cardIndex
          ? {
              ...card,
              image: media.url,
              ...(media.altText?.find((translation) => translation.language_id === activeLanguageId)?.altText
                ? { imageAlt: media.altText.find((translation) => translation.language_id === activeLanguageId)?.altText }
                : {}),
            }
          : item,
      );
      setLocalized((current) => ({
        ...current,
        [activeLanguageId]: {
          ...current[activeLanguageId],
          section: JSON.stringify({ ...section, items }, null, 2),
        },
      }));
      setMediaPickerOpen(false);
      setMediaPickerError("");
    } catch (pickerError) {
      setMediaPickerError(pickerError instanceof Error ? pickerError.message : "Could not apply the image.");
    }
  }

  const title = record
    ? `Edit ${resourceNouns[resource]}`
    : `Create ${resourceNouns[resource]}`;
  const saveLabel = resource === "messages"
    ? "Save changes"
    : record?.status === "published"
      ? "Save staged changes"
      : "Save draft";

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        ref={dialogRef}
        className="editor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        onKeyDown={trapFocus}
      >
        <header className="editor-header">
          <div>
            <p className="eyebrow">{record ? `RECORD · ${record.status ?? "inbox"}` : "NEW CONTENT · DRAFT BY DEFAULT"}</p>
            <h2 id="editor-title">{title}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Close editor" onClick={onClose}><X size={20} /></button>
        </header>
        {record?.status === "published" && (
          <div className="staged-note">
            <span className="status-dot status-dot-published" />
            Edits to published content are staged. Republish explicitly to apply them.
          </div>
        )}
        {resource === "media" && (
          <div className="staged-note">
            This form manages metadata only. File uploads are not enabled in Phase 5.
          </div>
        )}
        <form className="editor-form" onSubmit={(event) => void submit(event)}>
          {error && <div className="inline-alert" role="alert"><AlertCircle size={17} />{error}</div>}
          <div className="form-grid">
            {(resource === "about" || resource === "skills" || resource === "experiences" || resource === "projects") &&
              commonField("slug", "Slug")}
            {(resource === "skills" || resource === "experiences" || resource === "projects") &&
              commonField("order", "Display order", { type: "number" })}
            {resource === "settings" && commonField("key", "Setting key", { readOnly: true, hint: "Only the public portfolio-ui setting is available." })}
            {resource === "media" && (
              <>
                {commonField("filename", "Filename")}
                {commonField("url", "Public asset URL", { type: "url" })}
                {commonField("mimeType", "MIME type")}
                {commonField("sizeBytes", "File size (bytes)", { type: "number" })}
                {commonField("width", "Width (optional)", { type: "number" })}
                {commonField("height", "Height (optional)", { type: "number" })}
              </>
            )}
            {resource === "messages" && (
              <>
                {commonField("name", "Sender name", { readOnly: true })}
                {commonField("email", "Email address", { type: "email", readOnly: true })}
                {commonField("subject", "Subject", { readOnly: true })}
                <label className="form-field" htmlFor="common-message">
                  <span className="form-label">Message</span>
                  <textarea id="common-message" rows={6} value={common.message ?? ""} readOnly />
                </label>
                <label className="form-field" htmlFor="common-language-id">
                  <span className="form-label">Message locale</span>
                  <select id="common-language-id" value={common.language_id} disabled>
                    {portfolioLocales.map((locale) => <option value={locale} key={locale}>{localeLabels[locale]}</option>)}
                  </select>
                </label>
                <label className="form-field" htmlFor="common-status">
                  <span className="form-label">Inbox status</span>
                  <select
                    id="common-status"
                    value={common.status}
                    disabled={record?.status === "archived"}
                    onChange={(event) => setCommon((value) => ({ ...value, status: event.target.value }))}
                  >
                    {["new", "unread", "read", "replied", ...(record?.status === "archived" ? ["archived"] : [])].map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
                {record && (
                  <div className="message-context">
                    <p><strong>Received:</strong> {record.createdAt ? new Date(record.createdAt).toLocaleString() : "Unknown"}</p>
                    <p><strong>Location:</strong> {[record.city, record.region, record.country].filter(Boolean).join(", ") || "Not available"}</p>
                  </div>
                )}
              </>
            )}
          </div>

          {resource !== "messages" && (
            <section className="translation-editor" aria-label="Localized content">
              <div className="translation-heading">
                <div><h3>Translations</h3><p>Every language is edited independently. Missing translations stay blank.</p></div>
                <span className="required-badge">5 languages required</span>
              </div>
              <div className="locale-tabs" role="tablist" aria-label="Choose translation language">
                {portfolioLocales.map((locale) => (
                  <button
                    key={locale}
                    id={`locale-tab-${locale}`}
                    type="button"
                    role="tab"
                    aria-selected={activeLanguageId === locale}
                    aria-controls="locale-panel"
                    className={activeLanguageId === locale ? "locale-tab locale-tab-active" : "locale-tab"}
                    onClick={() => setActiveLanguageId(locale)}
                  >
                    {locale.toUpperCase()} <span>{localeLabels[locale]}</span>
                  </button>
                ))}
              </div>
              <div id="locale-panel" role="tabpanel" aria-labelledby={`locale-tab-${activeLanguageId}`} className="locale-panel">
                <div className="form-grid">
                  {fields.map((field) => (
                    <div className="localized-field-wrap" key={field.key}>
                      <InputField
                        field={field}
                        value={localized[activeLanguageId][field.key] ?? ""}
                        onChange={(value) => setLocalized((current) => ({
                          ...current,
                          [activeLanguageId]: { ...current[activeLanguageId], [field.key]: value },
                        }))}
                        error={fieldErrors[`translations.${activeLanguageId}.${field.key}`]}
                      />
                      {resource === "projects" && field.key === "image" && (
                        <button className="small-action" type="button" onClick={() => { setMediaPickerError(""); setMediaPickerOpen(true); }}>
                          <ImageIcon size={14} /> Choose from Media Library
                        </button>
                      )}
                      {resource === "about" && field.key === "section" && (
                        <div className="about-media-picker">
                          <label className="form-field" htmlFor="about-image-card">
                            <span className="form-label">Card image target · {activeLanguageId.toUpperCase()}</span>
                            <select
                              id="about-image-card"
                              value={aboutCardIndex}
                              disabled={getAboutCardCount(localized[activeLanguageId].section) === 0}
                              onChange={(event) => setAboutCardIndex(event.target.value)}
                            >
                              {Array.from(
                                { length: getAboutCardCount(localized[activeLanguageId].section) },
                                (_, index) => <option value={index} key={index}>Card {index + 1}</option>,
                              )}
                            </select>
                          </label>
                          <button
                            className="small-action"
                            type="button"
                            disabled={getAboutCardCount(localized[activeLanguageId].section) === 0}
                            onClick={() => { setMediaPickerError(""); setMediaPickerOpen(true); }}
                          >
                            <ImageIcon size={14} /> Choose card image
                          </button>
                          {getAboutCardCount(localized[activeLanguageId].section) === 0 && (
                            <span className="field-hint">Add card items to this language’s section JSON before selecting an image.</span>
                          )}
                        </div>
                      )}
                      {mediaPickerError && mediaPickerOpen && <span className="field-error" role="alert">{mediaPickerError}</span>}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <footer className="editor-footer">
            {record && <span className="editor-meta">ID {record._id}</span>}
            <div className="button-row">
              <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="button button-primary" disabled={saving}>
                {saving ? "Saving…" : saveLabel}
              </button>
            </div>
          </footer>
        </form>
      </section>
      {mediaPickerOpen && (
        <MediaPickerDialog
          onClose={() => setMediaPickerOpen(false)}
          onSelect={applySelectedMedia}
        />
      )}
    </div>
  );
}
