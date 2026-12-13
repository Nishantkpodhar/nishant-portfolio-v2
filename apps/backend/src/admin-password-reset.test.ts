import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";

import type { AdminBootstrapPrompts } from "./scripts/admin-create-flow.js";
import { promptForAdminPasswordReset } from "./scripts/admin-password-reset-flow.js";

class PromptStub implements AdminBootstrapPrompts {
  readonly lineQuestions: string[] = [];
  readonly hiddenQuestions: string[] = [];
  output = "";

  constructor(
    private readonly lineAnswers: string[],
    private readonly hiddenAnswers: string[],
  ) {}

  async askLine(question: string): Promise<string> {
    this.lineQuestions.push(question);
    const answer = this.lineAnswers.shift();
    if (answer === undefined) throw new Error("Missing test line answer");
    return answer;
  }

  async askHidden(question: string): Promise<string> {
    this.hiddenQuestions.push(question);
    const answer = this.hiddenAnswers.shift();
    if (answer === undefined) throw new Error("Missing test hidden answer");
    return answer;
  }

  write(message: string): void {
    this.output += message;
  }
}

test("password reset requires exact database and account confirmation and hides the password", async () => {
  const prompts = new PromptStub(
    ["RESET portfolio-local/admin@example.com"],
    ["a secure password with twelve chars", "a secure password with twelve chars"],
  );

  assert.equal(
    await promptForAdminPasswordReset("admin@example.com", "portfolio-local", prompts),
    "a secure password with twelve chars",
  );
  assert.deepEqual(prompts.lineQuestions, [
    "Type RESET portfolio-local/admin@example.com to continue: ",
  ]);
  assert.deepEqual(prompts.hiddenQuestions, [
    "New password (hidden): ",
    "Confirm new password (hidden): ",
  ]);
  assert.equal(prompts.output.includes("a secure password with twelve chars"), false);
});

test("password reset cancels after incorrect confirmations without requesting a password", async () => {
  const prompts = new PromptStub(["wrong", "still wrong", "no"], []);

  assert.equal(
    await promptForAdminPasswordReset("admin@example.com", "portfolio-local", prompts),
    null,
  );
  assert.equal(prompts.hiddenQuestions.length, 0);
  assert.ok(prompts.output.includes("No changes have been made"));
});

test("password reset rejects mismatched, short, and over-limit passwords", async () => {
  const mismatch = new PromptStub(
    ["RESET portfolio-local/admin@example.com"],
    ["first secure password", "different secure password"],
  );
  await assert.rejects(
    promptForAdminPasswordReset("admin@example.com", "portfolio-local", mismatch),
    /Passwords do not match/,
  );

  const tooShort = new PromptStub(
    ["RESET portfolio-local/admin@example.com"],
    ["short", "short"],
  );
  await assert.rejects(
    promptForAdminPasswordReset("admin@example.com", "portfolio-local", tooShort),
    (error: unknown) => error instanceof ZodError &&
      error.issues.some((issue) => issue.message.includes("at least 12 characters")),
  );

  const tooLong = "é".repeat(37);
  const overLimit = new PromptStub(
    ["RESET portfolio-local/admin@example.com"],
    [tooLong, tooLong],
  );
  await assert.rejects(
    promptForAdminPasswordReset("admin@example.com", "portfolio-local", overLimit),
    (error: unknown) => error instanceof ZodError &&
      error.issues.some((issue) => issue.message.includes("72 bytes")),
  );
});
