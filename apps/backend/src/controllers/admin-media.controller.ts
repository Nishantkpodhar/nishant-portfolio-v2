import { Router } from "express";

import { resourceDefinitions } from "../services/resource-definitions.js";
import {
  getRecord,
  listRecords,
  transitionRecord,
  updateRecord,
} from "../services/resource.service.js";
import { getMediaService } from "../services/media.runtime.js";
import { listQuerySchema } from "../validators/admin.schemas.js";
import { parseId, sendSuccess } from "./admin-resource.controller.js";

export function createAdminMediaController(
  getService: typeof getMediaService = getMediaService,
): Router {
  const router = Router();
  const definition = resourceDefinitions.media;

  router.get("/", async (request, response) => {
    const options = listQuerySchema.parse(request.query);
    const result = await listRecords(definition, options);
    sendSuccess(response, "Media retrieved", result);
  });

  router.post("/upload-signature", async (request, response) => {
    const signature = await getService().createUploadSignature(request.body);
    sendSuccess(response, "Upload signature created", signature);
  });

  router.post("/confirm-upload", async (request, response) => {
    const record = await getService().confirmUpload(request.body);
    sendSuccess(response, "Media upload verified", record, 201);
  });

  router.get("/:id", async (request, response) => {
    const record = await getRecord(definition, parseId(request));
    sendSuccess(response, "Media retrieved", record);
  });

  router.patch("/:id", async (request, response) => {
    const id = parseId(request);
    const record = await updateRecord(definition, id, request.body);
    sendSuccess(response, "Media metadata updated", record);
  });

  router.delete("/:id", async (request, response) => {
    const id = parseId(request);
    await getService().deleteMedia(id);
    sendSuccess(response, "Media deleted", null);
  });

  for (const action of ["publish", "republish", "unpublish", "archive", "draft"] as const) {
    router.post(`/:id/${action}`, async (request, response) => {
      const record = await transitionRecord(definition, parseId(request), action);
      sendSuccess(response, "Media status updated", record);
    });
  }

  return router;
}
