import { bootstrapAdminSchema } from "../validators/auth.schemas.js";
import type { AdminBootstrapPrompts } from "./admin-create-flow.js";

export async function promptForAdminPasswordReset(
  email: string,
  databaseName: string,
  prompts: AdminBootstrapPrompts,
): Promise<string | null> {
  const confirmationText = `RESET ${databaseName}/${email}`;
  prompts.write(
    `This changes the existing Admin password and revokes active sessions in ${databaseName}.\n`,
  );

  let confirmed = false;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    if (await prompts.askLine(`Type ${confirmationText} to continue: `) === confirmationText) {
      confirmed = true;
      break;
    }
    if (attempt < 3) {
      prompts.write("Confirmation did not match; no changes have been made.\n");
    }
  }

  if (!confirmed) {
    prompts.write("Password reset cancelled. No changes have been made.\n");
    return null;
  }

  const password = await prompts.askHidden("New password (hidden): ");
  const passwordConfirmation = await prompts.askHidden("Confirm new password (hidden): ");
  if (password !== passwordConfirmation) {
    throw new Error("Passwords do not match");
  }

  return bootstrapAdminSchema.pick({ password: true }).parse({ password }).password;
}
