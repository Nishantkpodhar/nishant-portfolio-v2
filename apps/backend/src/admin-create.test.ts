import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { ZodError } from "zod";

import {
  canReadHiddenPassword,
  createVerifiedBootstrapAdmin,
  formatAdminInputError,
  promptForBootstrapAdmin,
  readHiddenPassword,
  type AdminBootstrapPrompts,
  type BootstrapAdminInput,
} from "./scripts/admin-create-flow.js";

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

class FakeHiddenInput extends EventEmitter {
  isTTY = true;
  readonly rawModes: boolean[] = [];

  setRawMode(mode: boolean): this {
    this.rawModes.push(mode);
    return this;
  }

  resume(): this {
    return this;
  }

  pause(): this {
    return this;
  }
}

function validInput(): BootstrapAdminInput {
  return {
    email: "admin@example.com",
    displayName: "Portfolio Admin",
    password: "a secure password with twelve chars",
  };
}

test("bootstrap confirmation requires exact CREATE and never treats an email as confirmation", async () => {
  const prompts = new PromptStub(
    [
      "nishant.k.podhar@gmail.com",
      "CREATE",
      "  ADMIN@example.com ",
      " Nishant Kumar ",
    ],
    ["a secure password with twelve chars", "a secure password with twelve chars"],
  );

  const result = await promptForBootstrapAdmin(prompts);

  assert.deepEqual(result, {
    email: "admin@example.com",
    displayName: "Nishant Kumar",
    password: "a secure password with twelve chars",
  });
  assert.deepEqual(prompts.lineQuestions.slice(0, 3), [
    "Type CREATE to continue: ",
    "Type CREATE to continue: ",
    "Admin email: ",
  ]);
  assert.deepEqual(prompts.hiddenQuestions, ["Password (hidden): ", "Confirm password (hidden): "]);
  assert.ok(prompts.output.includes("the next prompt still expects CREATE"));
  assert.equal(prompts.output.includes("a secure password with twelve chars"), false);
});

test("bootstrap cancels after repeated incorrect confirmations without requesting credentials", async () => {
  const prompts = new PromptStub(["create", "admin@example.com", ""], []);

  assert.equal(await promptForBootstrapAdmin(prompts), null);
  assert.equal(prompts.lineQuestions.length, 3);
  assert.deepEqual(prompts.hiddenQuestions, []);
  assert.ok(prompts.output.includes("No account was created"));
});

test("bootstrap validates email and display name before asking for a password", async () => {
  const invalidEmail = new PromptStub(["CREATE", "not-an-email"], []);
  await assert.rejects(promptForBootstrapAdmin(invalidEmail), (error: unknown) =>
    error instanceof ZodError &&
    formatAdminInputError(error).startsWith("Email:"),
  );
  assert.deepEqual(invalidEmail.hiddenQuestions, []);

  const invalidName = new PromptStub(["CREATE", "admin@example.com", "  "], []);
  await assert.rejects(promptForBootstrapAdmin(invalidName), (error: unknown) =>
    error instanceof ZodError &&
    formatAdminInputError(error).startsWith("Display name:"),
  );
  assert.deepEqual(invalidName.hiddenQuestions, []);
});

test("bootstrap rejects password mismatch and enforces length and bcrypt byte limits", async () => {
  const mismatch = new PromptStub(
    ["CREATE", "admin@example.com", "Admin"],
    ["first secure password", "different secure password"],
  );
  await assert.rejects(promptForBootstrapAdmin(mismatch), /Passwords do not match/);

  const tooShort = new PromptStub(
    ["CREATE", "admin@example.com", "Admin"],
    ["short", "short"],
  );
  await assert.rejects(promptForBootstrapAdmin(tooShort), (error: unknown) =>
    error instanceof ZodError &&
    formatAdminInputError(error).includes("at least 12 characters"),
  );

  const tooManyBytes = "é".repeat(37);
  const tooLong = new PromptStub(
    ["CREATE", "admin@example.com", "Admin"],
    [tooManyBytes, tooManyBytes],
  );
  await assert.rejects(promptForBootstrapAdmin(tooLong), (error: unknown) =>
    error instanceof ZodError &&
    formatAdminInputError(error).includes("must not exceed 72 bytes"),
  );
});

test("hidden password input uses raw mode and never echoes the entered password", async () => {
  const input = new FakeHiddenInput();
  let output = "";
  const read = readHiddenPassword(input, { write: (chunk) => {
    output += chunk;
    return true;
  } }, "Password (hidden): ");
  input.emit("data", Buffer.from("private-passphrase"));
  input.emit("data", Buffer.from("\r"));

  assert.equal(await read, "private-passphrase");
  assert.equal(canReadHiddenPassword(input), true);
  assert.deepEqual(input.rawModes, [true, false]);
  assert.equal(output, "Password (hidden): \n");
  assert.equal(output.includes("private-passphrase"), false);
});

test("non-interactive password input fails before collecting credentials", async () => {
  const input = new FakeHiddenInput();
  input.isTTY = false;
  assert.equal(canReadHiddenPassword(input), false);
  await assert.rejects(
    readHiddenPassword(input, { write: () => true }, "Password (hidden): "),
    /interactive terminal/,
  );
});

test("bootstrap connection failure does not create an account and still disconnects", async () => {
  const calls: string[] = [];
  await assert.rejects(
    createVerifiedBootstrapAdmin(validInput(), {
      connect: async () => {
        calls.push("connect");
        throw new Error("ECONNREFUSED");
      },
      create: async () => {
        calls.push("create");
        return { email: "admin@example.com" };
      },
      isPersisted: async () => true,
      disconnect: async () => {
        calls.push("disconnect");
      },
    }),
    /ECONNREFUSED/,
  );
  assert.deepEqual(calls, ["connect", "disconnect"]);
});

test("bootstrap success is returned only after persistence verification and disconnect", async () => {
  const calls: string[] = [];
  const admin = await createVerifiedBootstrapAdmin(validInput(), {
    connect: async () => {
      calls.push("connect");
    },
    create: async (input) => {
      calls.push(`create:${input.email}`);
      return { email: input.email };
    },
    isPersisted: async (email) => {
      calls.push(`verify:${email}`);
      return true;
    },
    disconnect: async () => {
      calls.push("disconnect");
    },
  });

  assert.deepEqual(admin, { email: "admin@example.com" });
  assert.deepEqual(calls, [
    "connect",
    "create:admin@example.com",
    "verify:admin@example.com",
    "disconnect",
  ]);
});

test("bootstrap persistence verification failure is not reported as success", async () => {
  await assert.rejects(
    createVerifiedBootstrapAdmin(validInput(), {
      connect: async () => undefined,
      create: async (input) => ({ email: input.email }),
      isPersisted: async () => false,
      disconnect: async () => undefined,
    }),
    /could not be verified in MongoDB/,
  );
});
