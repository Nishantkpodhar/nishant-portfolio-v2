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
