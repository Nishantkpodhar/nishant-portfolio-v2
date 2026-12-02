import { Router } from "express";
import { Types } from "mongoose";
import type { Request, Response } from "express";

import { idParamsSchema, listQuerySchema } from "../validators/admin.schemas.js";
import type { ResourceDefinition } from "../services/resource-definitions.js";
import {
  createRecord,
  deleteRecord,
  getRecord,
  listRecords,
  transitionRecord,
  updateRecord,
} from "../services/resource.service.js";

export function sendSuccess(
  response: Response,
  message: string,
  data: unknown,
  status = 200,
): void {
  response.status(status).json({ success: true, message, data: serializeAdminData(data) });
}

export function serializeAdminData(value: unknown): unknown {
  if (
    value instanceof Date ||
    value instanceof Types.ObjectId ||
    Buffer.isBuffer(value) ||
    value === null ||
    typeof value !== "object"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(serializeAdminData);
  }

  const withObjectConverter = value as {
    toObject?: (options?: { versionKey?: boolean }) => Record<string, unknown>;
  };
  const plain =
    typeof withObjectConverter.toObject === "function"
      ? withObjectConverter.toObject({ versionKey: false })
      : (value as Record<string, unknown>);
  return Object.fromEntries(
    Object.entries(plain)
      .filter(([key]) => key !== "__v")
      .map(([key, item]) => [key, serializeAdminData(item)]),
  );
}

export function parseId(request: Request): string {
  return idParamsSchema.parse(request.params).id;
}

export function createAdminResourceController(definition: ResourceDefinition): Router {
  const router = Router();

  router.get("/", async (request, response) => {
    const options = listQuerySchema.parse(request.query);
    const result = await listRecords(definition, options);
    sendSuccess(response, "Records retrieved", result);
  });

  router.post("/", async (request, response) => {
    const record = await createRecord(definition, request.body);
    sendSuccess(response, "Record created as draft", record, 201);
  });

  router.get("/:id", async (request, response) => {
    const record = await getRecord(definition, parseId(request));
    sendSuccess(response, "Record retrieved", record);
  });

  router.patch("/:id", async (request, response) => {
    const record = await updateRecord(definition, parseId(request), request.body);
    sendSuccess(response, "Record updated or edits staged", record);
  });

  router.delete("/:id", async (request, response) => {
    await deleteRecord(definition, parseId(request));
    sendSuccess(response, "Record deleted", null);
  });

  if (definition.publishable) {
    router.post("/:id/publish", async (request, response) => {
      const record = await transitionRecord(definition, parseId(request), "publish");
      sendSuccess(response, "Draft published", record);
    });

    router.post("/:id/republish", async (request, response) => {
      const record = await transitionRecord(definition, parseId(request), "republish");
      sendSuccess(response, "Staged edits published", record);
    });

    router.post("/:id/unpublish", async (request, response) => {
      const record = await transitionRecord(definition, parseId(request), "unpublish");
      sendSuccess(response, "Record unpublished and saved as draft", record);
    });

    router.post("/:id/archive", async (request, response) => {
      const record = await transitionRecord(definition, parseId(request), "archive");
      sendSuccess(response, "Record archived", record);
    });

    router.post("/:id/draft", async (request, response) => {
      const record = await transitionRecord(definition, parseId(request), "draft");
      sendSuccess(response, "Record saved as draft", record);
    });
  }

  return router;
}
