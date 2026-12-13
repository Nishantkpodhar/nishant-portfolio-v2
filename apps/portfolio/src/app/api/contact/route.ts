import { randomUUID } from "node:crypto";
import { Resend } from "resend";
import { normalizeBackendBaseUrl } from "@/lib/api/backendPortfolioCore";

const responseMessages = {
  en: {
    invalidRequest: "Invalid request.",
    invalidDetails: "Please provide valid contact details.",
    unable: "Unable to save your message right now.",
    success: "Your message has been received successfully.",
  },
  hi: {
    invalidRequest: "अनुरोध मान्य नहीं है।",
    invalidDetails: "कृपया संपर्क की सही जानकारी दें।",
    unable: "अभी आपका संदेश सहेजा नहीं जा सका।",
    success: "आपका संदेश सफलतापूर्वक प्राप्त हुआ।",
  },
  de: {
    invalidRequest: "Ungültige Anfrage.",
    invalidDetails: "Bitte geben Sie gültige Kontaktdaten ein.",
    unable: "Ihre Nachricht kann derzeit nicht gespeichert werden.",
    success: "Ihre Nachricht wurde erfolgreich empfangen.",
  },
  fr: {
    invalidRequest: "Requête invalide.",
    invalidDetails: "Veuillez saisir des coordonnées valides.",
    unable: "Votre message ne peut pas être enregistré pour le moment.",
    success: "Votre message a bien été reçu.",
  },
  es: {
    invalidRequest: "Solicitud no válida.",
    invalidDetails: "Introduce datos de contacto válidos.",
    unable: "No se puede guardar tu mensaje en este momento.",
    success: "Tu mensaje se ha recibido correctamente.",
  },
} as const;

type Locale = keyof typeof responseMessages;
type ResponseMessage = keyof typeof responseMessages.en;

interface ContactEmail {
  from: string;
  to: string[];
  replyTo: string;
  subject: string;
  html: string;
}

interface ContactDependencies {
  backendUrl?: () => string;
  fetchBackend?: typeof fetch;
  getEmailConfig?: () => { apiKey?: string; to?: string; from?: string };
  sendEmail?: (apiKey: string, email: ContactEmail) => Promise<{ error?: unknown | null }>;
}

const maxBodyBytes = 16 * 1024;
const allowedFields = new Set(["name", "email", "subject", "message"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const idempotencyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getResponseMessage(request: Request, key: ResponseMessage): string {
  const requestedLocale =
    request.headers.get("accept-language")?.split(",")[0]?.split("-")[0]?.toLowerCase() ?? "en";
  const locale: Locale = Object.prototype.hasOwnProperty.call(
    responseMessages,
    requestedLocale,
  )
    ? (requestedLocale as Locale)
    : "en";

  return responseMessages[locale][key];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBodyBytes) throw new RangeError("Request body too large");

  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBodyBytes) {
      await reader.cancel();
      throw new RangeError("Request body too large");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

function logError(message: string, error: unknown): void {
  console.error(message, {
    errorType: error instanceof Error ? error.name : "UnknownError",
  });
}

function validateContactPayload(body: unknown):
  | { name: string; email: string; subject: string; message: string }
  | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const data = body as Record<string, unknown>;
  if (Object.keys(data).some((key) => !allowedFields.has(key))) return null;

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const subject = typeof data.subject === "string" ? data.subject.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";
  if (
    !name ||
    name.length > 100 ||
    !emailPattern.test(email) ||
    email.length > 254 ||
    !subject ||
    subject.length > 150 ||
    /[\r\n\u0000-\u001f\u007f]/.test(subject) ||
    message.length < 10 ||
    message.length > 5000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(message)
  ) {
    return null;
  }
  return { name, email, subject, message };
}

async function notifyByEmail(
  payload: { name: string; email: string; subject: string; message: string },
  getConfig: NonNullable<ContactDependencies["getEmailConfig"]>,
  sendEmail: NonNullable<ContactDependencies["sendEmail"]>,
): Promise<void> {
  let config: ReturnType<typeof getConfig>;
  try {
    config = getConfig();
  } catch (error) {
    logError("Contact email configuration failed after persistence", error);
    return;
  }
  const { apiKey, to, from } = config;
  if (!apiKey || !to || !from) return;

  try {
    const result = await sendEmail(apiKey, {
      from,
      to: [to],
      replyTo: payload.email,
      subject: `Portfolio Contact: ${payload.subject}`,
      html: `
        <h2>New Portfolio Contact Message</h2>
        <p><strong>Name:</strong> ${escapeHtml(payload.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(payload.email)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(payload.subject)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(payload.message).replace(/\n/g, "<br />")}</p>
      `,
    });
    if (result.error) logError("Contact email delivery failed after persistence", result.error);
  } catch (error) {
    logError("Contact email delivery failed after persistence", error);
  }
}

export function createContactPostHandler(dependencies: ContactDependencies = {}) {
  const backendUrl = dependencies.backendUrl ?? (() =>
    normalizeBackendBaseUrl(
      process.env.BACKEND_API_BASE_URL,
      process.env.NODE_ENV === "production",
    ));
  const fetchBackend = dependencies.fetchBackend ?? fetch;
  const getEmailConfig = dependencies.getEmailConfig ?? (() => ({
    apiKey: process.env.RESEND_API_KEY,
    to: process.env.CONTACT_TO_EMAIL,
    from: process.env.CONTACT_FROM_EMAIL,
  }));
  const sendEmail = dependencies.sendEmail ?? ((apiKey: string, email: ContactEmail) =>
    new Resend(apiKey).emails.send(email));

  return async function POST(request: Request): Promise<Response> {
    let body: unknown;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      const tooLarge = error instanceof RangeError;
      return Response.json(
        { success: false, message: getResponseMessage(request, "invalidRequest") },
        { status: tooLarge ? 413 : 400 },
      );
    }

    const payload = validateContactPayload(body);
    if (!payload) {
      return Response.json(
        { success: false, message: getResponseMessage(request, "invalidDetails") },
        { status: 400 },
      );
    }

    const suppliedIdempotencyKey = request.headers.get("idempotency-key");
    if (suppliedIdempotencyKey && !idempotencyPattern.test(suppliedIdempotencyKey)) {
      return Response.json(
        { success: false, message: getResponseMessage(request, "invalidRequest") },
        { status: 400 },
      );
    }

    let response: Response;
    try {
      const url = new URL("/api/v1/public/contact", backendUrl());
      response = await fetchBackend(url, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "Accept-Language": request.headers.get("accept-language") ?? "en",
          "Idempotency-Key": suppliedIdempotencyKey ?? randomUUID(),
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      logError("Contact persistence request failed", error);
      return Response.json(
        { success: false, message: getResponseMessage(request, "unable") },
        { status: 503 },
      );
    }

    let backendBody: unknown;
    try {
      const text = await response.text();
      if (new TextEncoder().encode(text).byteLength > 4096) throw new Error("Response too large");
      backendBody = JSON.parse(text) as unknown;
    } catch {
      return Response.json(
        { success: false, message: getResponseMessage(request, "unable") },
        { status: 502 },
      );
    }

    if (
      !response.ok ||
      !backendBody ||
      typeof backendBody !== "object" ||
      !("success" in backendBody) ||
      backendBody.success !== true
    ) {
      const status = response.status === 400 || response.status === 429 ? response.status : 503;
      const retryAfter = response.headers.get("Retry-After");
      const headers = status === 429 && retryAfter && /^\d+$/.test(retryAfter)
        ? { "Retry-After": retryAfter }
        : undefined;
      return Response.json(
        {
          success: false,
          message:
            response.status === 400
              ? getResponseMessage(request, "invalidDetails")
              : getResponseMessage(request, "unable"),
        },
        { status, headers },
      );
    }

    await notifyByEmail(payload, getEmailConfig, sendEmail);
    return Response.json(
      { success: true, message: getResponseMessage(request, "success") },
      { status: 200 },
    );
  };
}

export const POST = createContactPostHandler();
