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

test("contact endpoint validates and safely sends a localized message", async () => {
  let sentEmail: { replyTo: string; subject: string; html: string } | undefined;
  const handler = createContactPostHandler({
    getConfig: () => ({ apiKey: "test-key", to: "owner@example.com", from: "site@example.com" }),
    sendEmail: async (_apiKey, email) => {
      sentEmail = email;
      return { error: null };
    },
  });
  const response = await handler(request(JSON.stringify({
    ...validPayload,
    name: "<Ada>",
    message: "<script>alert(1)</script> This is a safe test message.",
  }), { "Accept-Language": "fr-FR,fr;q=0.9" }));
  const body = await response.json() as { message: string };

  assert.equal(response.status, 200);
  assert.equal(body.message, "Votre message a bien été envoyé.");
  assert.equal(sentEmail?.replyTo, validPayload.email);
  assert.equal(sentEmail?.subject, "Portfolio Contact: A question");
  assert.match(String(sentEmail?.html), /&lt;script&gt;/);
  assert.doesNotMatch(String(sentEmail?.html), /<script>/);
});

test("contact endpoint rejects malformed, invalid, and oversized requests", async () => {
  const handler = createContactPostHandler({
    getConfig: () => ({ apiKey: "test-key", to: "owner@example.com", from: "site@example.com" }),
    sendEmail: async () => ({ error: null }),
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
});

test("contact endpoint reports provider errors without returning their details", async () => {
  const handler = createContactPostHandler({
    getConfig: () => ({ apiKey: "test-key", to: "owner@example.com", from: "site@example.com" }),
    sendEmail: async () => ({ error: new Error("private provider failure") }),
  });
  const response = await handler(request(JSON.stringify(validPayload)));
  const body = await response.json() as { message: string };

  assert.equal(response.status, 502);
  assert.equal(body.message, "Unable to send your message right now.");
  assert.doesNotMatch(JSON.stringify(body), /private provider failure/);
});

test("contact endpoint does not call email provider when configuration is absent", async () => {
  let sent = false;
  const handler = createContactPostHandler({
    getConfig: () => ({}),
    sendEmail: async () => {
      sent = true;
      return { error: null };
    },
  });
  const response = await handler(request(JSON.stringify(validPayload)));

  assert.equal(response.status, 500);
  assert.equal(sent, false);
});
