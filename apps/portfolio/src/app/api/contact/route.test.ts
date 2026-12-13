import assert from "node:assert/strict";
import test from "node:test";

import { createContactPostHandler } from "./route";

const validPayload = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  subject: "A question",
  message: "I would like to discuss a project.",
};

function request(body: string, headers: HeadersInit = {}): Request {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

function successfulBackend(fetchCalls: Array<{ url: string; body: string; key: string | null }>) {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    fetchCalls.push({
      url: String(input),
      body: String(init?.body),
      key: new Headers(init?.headers).get("Idempotency-Key"),
    });
    return Response.json({
      success: true,
      message: "Contact message received",
      data: { duplicate: false },
    }, { status: 201 });
  };
}

test("contact endpoint persists before success and sends optional escaped email notification", async () => {
  const fetchCalls: Array<{ url: string; body: string; key: string | null }> = [];
  let sentEmail: { replyTo: string; subject: string; html: string } | undefined;
  const handler = createContactPostHandler({
    backendUrl: () => "http://localhost:4000",
    fetchBackend: successfulBackend(fetchCalls),
    getEmailConfig: () => ({ apiKey: "test-key", to: "owner@example.com", from: "site@example.com" }),
    sendEmail: async (_apiKey, email) => {
      sentEmail = email;
      return { error: null };
    },
  });
  const response = await handler(request(JSON.stringify({
    ...validPayload,
    name: "<Ada>",
    email: "ADA@example.com",
    message: "<script>alert(1)</script> This is a safe test message.",
  }), {
    "Accept-Language": "fr-FR,fr;q=0.9",
    "Idempotency-Key": "123e4567-e89b-42d3-a456-426614174000",
  }));
  const body = await response.json() as { message: string };

  assert.equal(response.status, 200);
  assert.equal(body.message, "Votre message a bien été reçu.");
  assert.deepEqual(fetchCalls, [{
    url: "http://localhost:4000/api/v1/public/contact",
    body: JSON.stringify({
      ...validPayload,
      name: "<Ada>",
      email: "ada@example.com",
      message: "<script>alert(1)</script> This is a safe test message.",
    }),
    key: "123e4567-e89b-42d3-a456-426614174000",
  }]);
  assert.equal(sentEmail?.replyTo, "ada@example.com");
  assert.equal(sentEmail?.subject, "Portfolio Contact: A question");
  assert.match(String(sentEmail?.html), /&lt;script&gt;/);
  assert.doesNotMatch(String(sentEmail?.html), /<script>/);
});

test("contact endpoint rejects malformed, invalid, and oversized requests before persistence", async () => {
  let fetchCount = 0;
  const handler = createContactPostHandler({
    fetchBackend: async () => {
      fetchCount += 1;
      return Response.json({ success: true });
    },
  });

  assert.equal((await handler(request("{"))).status, 400);
  const invalidSubject = await handler(
    request(JSON.stringify({ ...validPayload, subject: "bad\r\nsubject" })),
  );
  const invalidMessage = await handler(
    request(JSON.stringify({ ...validPayload, message: "short" })),
  );
  const oversized = await handler(
    request(JSON.stringify({ ...validPayload, message: "x".repeat(17_000) })),
  );
  assert.equal(invalidSubject.status, 400);
  assert.equal(invalidMessage.status, 400);
  assert.equal(oversized.status, 413);
  assert.equal(fetchCount, 0);
});

test("contact endpoint does not report success when the backend fails", async () => {
  const handler = createContactPostHandler({
    backendUrl: () => "http://localhost:4000",
    fetchBackend: async () => Response.json({
      success: false,
      message: "Database unavailable",
      code: "DATABASE_UNAVAILABLE",
    }, { status: 503 }),
  });
  const response = await handler(request(JSON.stringify(validPayload)));
  const body = await response.json() as { message: string };

  assert.equal(response.status, 503);
  assert.equal(body.message, "Unable to save your message right now.");
  assert.doesNotMatch(JSON.stringify(body), /Database unavailable/);
});

test("contact endpoint preserves a valid backend Retry-After for rate limits", async () => {
  const handler = createContactPostHandler({
    backendUrl: () => "http://localhost:4000",
    fetchBackend: async () => Response.json(
      { success: false, code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": "3600" } },
    ),
  });
  const response = await handler(request(JSON.stringify(validPayload)));

  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "3600");
});

test("email delivery failure does not undo a contact message already persisted", async () => {
  const handler = createContactPostHandler({
    backendUrl: () => "http://localhost:4000",
    fetchBackend: async () => Response.json({ success: true }, { status: 201 }),
    getEmailConfig: () => ({ apiKey: "test-key", to: "owner@example.com", from: "site@example.com" }),
    sendEmail: async () => ({ error: new Error("private provider failure") }),
  });
  const response = await handler(request(JSON.stringify(validPayload)));

  assert.equal(response.status, 200);
});

test("contact endpoint succeeds without email configuration after backend persistence", async () => {
  let sent = false;
  const handler = createContactPostHandler({
    backendUrl: () => "http://localhost:4000",
    fetchBackend: async () => Response.json({ success: true }, { status: 201 }),
    getEmailConfig: () => ({}),
    sendEmail: async () => {
      sent = true;
      return { error: null };
    },
  });
  const response = await handler(request(JSON.stringify(validPayload)));

  assert.equal(response.status, 200);
  assert.equal(sent, false);
});
