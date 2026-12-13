export interface SeedOptions {
  apply: boolean;
  confirmDatabase?: string;
  allowTtlIndexes: boolean;
}

export function parseSeedArguments(args: string[]): SeedOptions {
  let apply = false;
  let dryRun = false;
  let confirmDatabase: string | undefined;
  let allowTtlIndexes = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    const nextArgument = args[index + 1];
    if (argument === "--apply" && !apply) {
      apply = true;
    } else if (argument === "--dry-run" && !dryRun) {
      dryRun = true;
    } else if (argument === "--allow-ttl-indexes" && !allowTtlIndexes) {
      allowTtlIndexes = true;
    } else if (
      argument === "--confirm-database" &&
      confirmDatabase === undefined &&
      nextArgument &&
      !nextArgument.startsWith("--")
    ) {
      confirmDatabase = nextArgument;
      index += 1;
    } else {
      throw new Error(
        "Use no arguments or --dry-run for a read-only plan; use --apply --confirm-database <database> to write",
      );
    }
  }

  if (apply && dryRun) {
    throw new Error("--apply and --dry-run cannot be used together");
  }
  if (apply && !confirmDatabase) {
    throw new Error("--apply requires --confirm-database <database>");
  }
  if (!apply && confirmDatabase) {
    throw new Error("--confirm-database is only valid with --apply");
  }
  if (allowTtlIndexes && !apply) {
    throw new Error("--allow-ttl-indexes is only valid with --apply");
  }
  return {
    apply,
    ...(confirmDatabase ? { confirmDatabase } : {}),
    allowTtlIndexes,
  };
}

export function insertOnlyUpsert<T extends object>(
  identityField: "slug" | "key",
  identityValue: string,
  document: T,
) {
  return {
    updateOne: {
      filter: { [identityField]: identityValue },
      update: { $setOnInsert: document },
      upsert: true as const,
    },
  };
}
