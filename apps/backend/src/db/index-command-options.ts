export interface IndexCommandOptions {
  apply: boolean;
  confirmDatabase?: string;
  allowTtlIndexes: boolean;
}

export function parseIndexCommandArguments(args: string[]): IndexCommandOptions {
  let apply = false;
  let confirmDatabase: string | undefined;
  let allowTtlIndexes = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    const nextArgument = args[index + 1];
    if (argument === "--apply" && !apply) {
      apply = true;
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
        "Use no arguments to inspect indexes, or --apply --confirm-database <database> to create them",
      );
    }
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
