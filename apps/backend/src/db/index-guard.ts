import type { Connection, Model, PipelineStage } from "mongoose";

const duplicateSampleLimit = 6;
const diagnosticMaxTimeMS = 10_000;

type Database = NonNullable<Connection["db"]>;

interface IndexOptions {
  unique?: boolean | [true, string];
  sparse?: boolean;
  expireAfterSeconds?: number;
  partialFilterExpression?: object;
}

interface ExistingIndex {
  key: Record<string, unknown>;
  unique?: boolean;
  sparse?: boolean;
  expireAfterSeconds?: number;
  partialFilterExpression?: object;
}

export interface UniqueIndexDuplicate {
  fields: string[];
  duplicateGroups: number;
  sampleIsCapped: boolean;
}

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

export function indexMatchesSchema(
  actual: ExistingIndex,
  keys: Record<string, unknown>,
  options: IndexOptions,
): boolean {
  return (
    sameValue(actual.key, keys) &&
    Boolean(actual.unique) === Boolean(options.unique) &&
    Boolean(actual.sparse) === Boolean(options.sparse) &&
    (actual.expireAfterSeconds ?? null) === (options.expireAfterSeconds ?? null) &&
    sameValue(actual.partialFilterExpression, options.partialFilterExpression)
  );
}

export function buildDuplicateKeyPipeline(
  keys: Record<string, unknown>,
  options: Pick<IndexOptions, "sparse" | "partialFilterExpression">,
): PipelineStage[] {
  const fields = Object.keys(keys);
  const matchClauses: Record<string, unknown>[] = [];

  if (options.partialFilterExpression) {
    matchClauses.push(options.partialFilterExpression as Record<string, unknown>);
  }
  if (options.sparse) {
    matchClauses.push({
      $or: fields.map((field) => ({ [field]: { $exists: true } })),
    });
  }

  const match =
    matchClauses.length === 0
      ? undefined
      : matchClauses.length === 1
        ? matchClauses[0]
        : { $and: matchClauses };

  return [
    ...(match ? [{ $match: match } as PipelineStage] : []),
    {
      $group: {
        _id: Object.fromEntries(fields.map((field) => [field, `$${field}`])),
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
    { $limit: duplicateSampleLimit },
  ];
}

export async function findUniqueIndexDuplicates<T>(
  model: Model<T>,
  database: Database,
): Promise<UniqueIndexDuplicate[]> {
  const collectionExists = await database
    .listCollections({ name: model.collection.name }, { nameOnly: true })
    .hasNext();
  if (!collectionExists) return [];

  const actualIndexes = await model.collection.indexes();
  const duplicateIndexes: UniqueIndexDuplicate[] = [];

  for (const [keys, options] of model.schema.indexes()) {
    if (!options.unique) continue;
    if (actualIndexes.some((index) => indexMatchesSchema(index, keys, options))) continue;

    const duplicates = await model
      .aggregate<{ count: number }>(buildDuplicateKeyPipeline(keys, options))
      .option({ maxTimeMS: diagnosticMaxTimeMS })
      .exec();
    if (duplicates.length > 0) {
      duplicateIndexes.push({
        fields: Object.keys(keys),
        duplicateGroups: duplicates.length,
        sampleIsCapped: duplicates.length === duplicateSampleLimit,
      });
    }
  }

  return duplicateIndexes;
}

export async function hasInvalidDateValues<T>(
  model: Model<T>,
  field: string,
): Promise<boolean> {
  const result = await model
    .aggregate<{ invalid: number }>([
      { $match: { [field]: { $not: { $type: "date" } } } },
      { $limit: 1 },
      { $count: "invalid" },
    ])
    .option({ maxTimeMS: diagnosticMaxTimeMS })
    .exec();
  return result.length > 0;
}
