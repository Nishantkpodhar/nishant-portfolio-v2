import type { Model } from "mongoose";
import type { ZodType } from "zod";

import {
  AboutModel,
  ExperienceModel,
  MediaModel,
  MessageModel,
  ProjectModel,
  SettingModel,
  SkillModel,
} from "../models/index.js";
import { resourceSchemas, resourceUpdateSchemas } from "../validators/admin.schemas.js";
import { adaptModel } from "./model-adapter.js";
import type { ResourceModel } from "./model-adapter.js";

export type ResourceName =
  | "about"
  | "skills"
  | "experiences"
  | "projects"
  | "messages"
  | "settings"
  | "media";

export interface ResourceDefinition {
  model: ResourceModel;
  createSchema: ZodType;
  updateSchema: ZodType;
  publishable: boolean;
  searchableFields: string[];
  filterFields: string[];
  sortFields: string[];
  identityField: "slug" | "key" | null;
  mediaReferenceFields: boolean;
}

const publishableDefinition = <T>(
  model: Model<T>,
  createSchema: ZodType,
  updateSchema: ZodType,
  identityField: "slug" | "key",
  searchableFields: string[],
  sortFields: string[],
  mediaReferenceFields = false,
): ResourceDefinition => ({
  model: adaptModel(model),
  createSchema,
  updateSchema,
  publishable: true,
  searchableFields,
  filterFields: ["status", identityField],
  sortFields,
  identityField,
  mediaReferenceFields,
});

export const resourceDefinitions: Record<ResourceName, ResourceDefinition> = {
  about: publishableDefinition(
    AboutModel,
    resourceSchemas.about.create,
    resourceUpdateSchemas.about,
    "slug",
    ["slug"],
    ["createdAt", "updatedAt", "slug"],
    true,
  ),
  skills: publishableDefinition(
    SkillModel,
    resourceSchemas.skills.create,
    resourceUpdateSchemas.skills,
    "slug",
    ["slug"],
    ["createdAt", "updatedAt", "slug", "order"],
  ),
  experiences: publishableDefinition(
    ExperienceModel,
    resourceSchemas.experiences.create,
    resourceUpdateSchemas.experiences,
    "slug",
    ["slug"],
    ["createdAt", "updatedAt", "slug", "order"],
  ),
  projects: publishableDefinition(
    ProjectModel,
    resourceSchemas.projects.create,
    resourceUpdateSchemas.projects,
    "slug",
    ["slug"],
    ["createdAt", "updatedAt", "slug", "order"],
    true,
  ),
  messages: {
    model: adaptModel(MessageModel),
    createSchema: resourceSchemas.messages.create,
    updateSchema: resourceSchemas.messages.update,
    publishable: false,
    searchableFields: ["name", "email", "subject"],
    filterFields: ["status", "language_id"],
    sortFields: ["createdAt", "updatedAt", "name", "email", "subject"],
    identityField: null,
    mediaReferenceFields: false,
  },
  settings: publishableDefinition(
    SettingModel,
    resourceSchemas.settings.create,
    resourceUpdateSchemas.settings,
    "key",
    ["key"],
    ["createdAt", "updatedAt", "key"],
    true,
  ),
  media: {
    model: adaptModel(MediaModel),
    createSchema: resourceSchemas.media.create,
    updateSchema: resourceUpdateSchemas.media,
    publishable: true,
    searchableFields: ["filename", "mimeType"],
    filterFields: ["status", "resourceType"],
    sortFields: ["createdAt", "updatedAt", "filename"],
    identityField: null,
    mediaReferenceFields: false,
  },
};

export const contentResourceNames: ResourceName[] = [
  "about",
  "skills",
  "experiences",
  "projects",
  "settings",
  "media",
];
