import { ZodError } from "zod";

import { bootstrapAdminSchema } from "../validators/auth.schemas.js";

export interface AdminBootstrapPrompts {
  askLine(question: string): Promise<string>;
  askHidden(question: string): Promise<string>;
  write(message: string): void;
}

export interface BootstrapAdminInput {
  email: string;
  displayName: string;
  password: string;
}

export interface BootstrapAdminRecord {
  email: string;
}

export interface BootstrapAdminPersistence {
  connect(): Promise<void>;
  create(input: BootstrapAdminInput): Promise<BootstrapAdminRecord>;
  isPersisted(email: string): Promise<boolean>;
  disconnect(): Promise<void>;
}

type PasswordDataListener = (chunk: Buffer | string) => void;

export interface HiddenPasswordInput {
  isTTY?: boolean;
  setRawMode?: (mode: boolean) => unknown;
  resume(): unknown;
  pause(): unknown;
  on(event: "data", listener: PasswordDataListener): unknown;
  off(event: "data", listener: PasswordDataListener): unknown;
  once(event: "error", listener: (error: Error) => void): unknown;
  off(event: "error", listener: (error: Error) => void): unknown;
  once(event: "end", listener: () => void): unknown;
  off(event: "end", listener: () => void): unknown;
}

export function canReadHiddenPassword(
  input: HiddenPasswordInput,
): input is HiddenPasswordInput & { setRawMode: (mode: boolean) => unknown } {
  return Boolean(input.isTTY && typeof input.setRawMode === "function");
}

export function readHiddenPassword(
  input: HiddenPasswordInput,
  output: Pick<NodeJS.WriteStream, "write">,
  question: string,
): Promise<string> {
  if (!canReadHiddenPassword(input)) {
    return Promise.reject(
      new Error("Run this command in an interactive terminal to enter the password securely"),
    );
  }

  const setRawMode = input.setRawMode;
  return new Promise((resolve, reject) => {
    let value = "";
    let active = true;
    const restoreTerminal = () => {
      input.off("data", onData);
      input.off("error", onError);
      input.off("end", onEnd);
      try {
        setRawMode.call(input, false);
      } finally {
        input.pause();
        output.write("\n");
      }
    };
    const finish = (error?: Error, result?: string) => {
      if (!active) return;
      active = false;
      try {
        restoreTerminal();
      } catch (restoreError) {
        reject(restoreError);
        return;
      }
      if (error) reject(error);
      else resolve(result ?? "");
    };
    const onData: PasswordDataListener = (chunk) => {
      for (const character of Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk) {
        if (character === "\u0003") {
          finish(new Error("Password input cancelled"));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish(undefined, value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else {
          value += character;
        }
      }
    };
    const onError = (error: Error) => finish(error);
    const onEnd = () => finish(new Error("Password input ended before completion"));

    try {
      output.write(question);
      setRawMode.call(input, true);
      input.on("data", onData);
      input.once("error", onError);
      input.once("end", onEnd);
      input.resume();
    } catch (error) {
      finish(error instanceof Error ? error : new Error("Password input failed"));
    }
  });
}

export function formatAdminInputError(error: ZodError): string {
  return error.issues
    .map((issue) => {
      const field = issue.path[0];
      const label = field === "email"
        ? "Email"
        : field === "displayName"
          ? "Display name"
          : field === "password"
            ? "Password"
            : "Admin details";
      return `${label}: ${issue.message}`;
    })
    .join("\n");
}

export async function promptForBootstrapAdmin(
  prompts: AdminBootstrapPrompts,
): Promise<BootstrapAdminInput | null> {
  prompts.write(
    "Initial Admin setup creates the first administrator account. " +
      "Type CREATE at the confirmation prompt; email and display name are requested afterward.\n",
  );

  let confirmed = false;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    if (await prompts.askLine("Type CREATE to continue: ") === "CREATE") {
      confirmed = true;
      break;
    }
    if (attempt < 3) {
      prompts.write(
        "Confirmation must be exactly CREATE. The account has not been created; " +
          "the next prompt still expects CREATE.\n",
      );
    }
  }

  if (!confirmed) {
    prompts.write("Admin setup cancelled. No account was created.\n");
    return null;
  }

  const email = bootstrapAdminSchema.pick({ email: true }).parse({
    email: await prompts.askLine("Admin email: "),
  }).email;
  const displayName = bootstrapAdminSchema.pick({ displayName: true }).parse({
    displayName: await prompts.askLine("Display name: "),
  }).displayName;
  const password = await prompts.askHidden("Password (hidden): ");
  const passwordConfirmation = await prompts.askHidden("Confirm password (hidden): ");
  if (password !== passwordConfirmation) {
    throw new Error("Passwords do not match");
  }

  return bootstrapAdminSchema.parse({ email, displayName, password });
}

export async function createVerifiedBootstrapAdmin(
  input: BootstrapAdminInput,
  persistence: BootstrapAdminPersistence,
): Promise<BootstrapAdminRecord> {
  try {
    await persistence.connect();
    const admin = await persistence.create(input);
    if (!await persistence.isPersisted(admin.email)) {
      throw new Error("Created Admin account could not be verified in MongoDB.");
    }
    return admin;
  } finally {
    await persistence.disconnect();
  }
}
