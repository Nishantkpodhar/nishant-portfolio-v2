import type { FilterQuery, Model, SortOrder } from "mongoose";
import { findPublished } from "../models/publication.js";
import type { PublicationFields } from "../models/model.types.js";

export interface ResourceDocument {
  get(path: string): unknown;
  set(pathOrValues: string | Record<string, unknown>, value?: unknown): void;
  save(): Promise<ResourceDocument>;
  toObject(options?: { versionKey?: boolean }): Record<string, unknown>;
}

export interface ResourceListQuery {
  sort(value: Record<string, SortOrder>): ResourceListQuery;
  skip(value: number): ResourceListQuery;
  limit(value: number): ResourceListQuery;
  exec(): Promise<Record<string, unknown>[]>;
}

export interface ResourceModel {
  find(filter: Record<string, unknown>): ResourceListQuery;
  findPublished(filter?: Record<string, unknown>): ResourceListQuery;
  findById(id: string): { exec(): Promise<ResourceDocument | null> };
  findByIdAndDelete(id: string): { exec(): Promise<unknown | null> };
  countDocuments(filter: Record<string, unknown>): { exec(): Promise<number> };
  create(value: Record<string, unknown>): Promise<ResourceDocument>;
}

export function adaptModel<T>(model: Model<T>): ResourceModel {
  const createListQuery = (
    queryFactory: (
      sort: Record<string, SortOrder>,
      skip: number,
      limit: number,
    ) => Promise<unknown[]>,
  ): ResourceListQuery => {
    let sortValue: Record<string, SortOrder> = {};
    let skipValue = 0;
    let limitValue = 0;
    const query: ResourceListQuery = {
      sort(value) {
        sortValue = value;
        return query;
      },
      skip(value) {
        skipValue = value;
        return query;
      },
      limit(value) {
        limitValue = value;
        return query;
      },
      async exec() {
        return (await queryFactory(sortValue, skipValue, limitValue)) as Record<string, unknown>[];
      },
    };
    return query;
  };

  const runList = (
    filter: Record<string, unknown>,
    publishedOnly: boolean,
  ): ResourceListQuery =>
    createListQuery(async (sort, skip, limit) => {
      const typedFilter = filter as FilterQuery<T>;
      const query = publishedOnly
        ? findPublished(
            model as Model<T & PublicationFields>,
            filter as FilterQuery<T & PublicationFields>,
          )
        : model.find(typedFilter);
      return query.sort(sort).skip(skip).limit(limit).lean().exec() as Promise<unknown[]>;
    });

  return {
    find: (filter) => runList(filter, false),
    findPublished: (filter = {}) => runList(filter, true),
    findById: (id) => ({
      async exec() {
        return (await model.findById(id).exec()) as ResourceDocument | null;
      },
    }),
    findByIdAndDelete: (id) => ({
      async exec() {
        return model.findByIdAndDelete(id).exec();
      },
    }),
    countDocuments: (filter) => ({
      async exec() {
        return model.countDocuments(filter as FilterQuery<T>).exec();
      },
    }),
    async create(value) {
      return (await model.create(value as Partial<T>)) as ResourceDocument;
    },
  };
}
