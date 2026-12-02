import { Resend } from "resend";

const responseMessages = {
  en: {
    notConfigured: "Email service is not configured.",
    invalidRequest: "Invalid request.",
    invalidDetails: "Please provide valid contact details.",
    unable: "Unable to send your message right now.",
    success: "Your message has been sent successfully.",
    error: "Something went wrong. Please try again.",
  },
  hi: {
    notConfigured: "ईमेल सेवा कॉन्फ़िगर नहीं है।",
    invalidRequest: "अनुरोध मान्य नहीं है।",
    invalidDetails: "कृपया संपर्क की सही जानकारी दें।",
    unable: "अभी आपका संदेश नहीं भेजा जा सका।",
    success: "आपका संदेश सफलतापूर्वक भेज दिया गया है।",
    error: "कुछ गलत हुआ। कृपया फिर प्रयास करें।",
  },
  de: {
    notConfigured: "Der E-Mail-Dienst ist nicht konfiguriert.",
    invalidRequest: "Ungültige Anfrage.",
    invalidDetails: "Bitte geben Sie gültige Kontaktdaten ein.",
    unable: "Ihre Nachricht kann derzeit nicht gesendet werden.",
    success: "Ihre Nachricht wurde erfolgreich gesendet.",
    error: "Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.",
  },
  fr: {
    notConfigured: "Le service de messagerie n’est pas configuré.",
    invalidRequest: "Requête invalide.",
    invalidDetails: "Veuillez saisir des coordonnées valides.",
    unable: "Votre message ne peut pas être envoyé pour le moment.",
    success: "Votre message a bien été envoyé.",
    error: "Une erreur est survenue. Veuillez réessayer.",
  },
  es: {
    notConfigured: "El servicio de correo no está configurado.",
    invalidRequest: "Solicitud no válida.",
    invalidDetails: "Introduce datos de contacto válidos.",
    unable: "No se puede enviar tu mensaje en este momento.",
    success: "Tu mensaje se ha enviado correctamente.",
    error: "Se ha producido un error. Inténtalo de nuevo.",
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
  getConfig?: () => {
    apiKey?: string;
    to?: string;
    from?: string;
  };
  sendEmail?: (apiKey: string, email: ContactEmail) => Promise<{ error?: unknown | null }>;
}

const maxBodyBytes = 16 * 1024;

function getResponseMessage(request: Request, key: ResponseMessage): string {
  const requestedLocale =
    request.headers.get("accept-language")?.split(",")[0]?.split("-")[0] ?? "en";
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

export function createContactPostHandler(dependencies: ContactDependencies = {}) {
  const getConfig = dependencies.getConfig ?? (() => ({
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
        { message: getResponseMessage(request, "invalidRequest") },
        { status: tooLarge ? 413 : 400 },
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { message: getResponseMessage(request, "invalidRequest") },
        { status: 400 },
      );
    }

    const data = body as Record<string, unknown>;
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const subject = typeof data.subject === "string" ? data.subject.trim() : "";
    const message = typeof data.message === "string" ? data.message.trim() : "";
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !name ||
      name.length > 100 ||
      !emailPattern.test(email) ||
      email.length > 254 ||
      !subject ||
      subject.length > 150 ||
      /[\r\n]/.test(subject) ||
      message.length < 10 ||
      message.length > 5000
    ) {
      return Response.json(
        { message: getResponseMessage(request, "invalidDetails") },
        { status: 400 },
      );
    }

    let configuration: ReturnType<typeof getConfig>;
    try {
      configuration = getConfig();
    } catch (error) {
      logError("Contact service configuration failed", error);
      return Response.json(
        { message: getResponseMessage(request, "error") },
        { status: 500 },
      );
    }

    const { apiKey, to, from } = configuration;
    if (!apiKey || !to || !from) {
      return Response.json(
        { message: getResponseMessage(request, "notConfigured") },
        { status: 500 },
      );
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");
    try {
      const result = await sendEmail(apiKey, {
        from,
        to: [to],
        replyTo: email,
        subject: `Portfolio Contact: ${subject}`,
        html: `
          <h2>New Portfolio Contact Message</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Subject:</strong> ${safeSubject}</p>
          <p><strong>Message:</strong></p>
          <p>${safeMessage}</p>
        `,
      });

      if (result.error) {
        logError("Contact email delivery failed", result.error);
        return Response.json(
          { message: getResponseMessage(request, "unable") },
          { status: 502 },
        );
      }
    } catch (error) {
      logError("Contact email delivery failed", error);
      return Response.json(
        { message: getResponseMessage(request, "unable") },
        { status: 502 },
      );
    }

    return Response.json(
      { message: getResponseMessage(request, "success") },
      { status: 200 },
    );
  };
}

export const POST = createContactPostHandler();
