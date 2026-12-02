import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";

import { MediaLibrary } from "./MediaLibrary";
import { MediaAssetCard, MediaDetailDialog } from "./MediaAssetViews";

test("Media Library renders upload limits, localized alt text, filters, and empty/loading states", () => {
  const markup = renderToStaticMarkup(createElement(MediaLibrary));

  assert.ok(markup.includes("JPEG, PNG, WebP up to 10 MiB; PDF up to 20 MiB."));
  assert.ok(markup.includes("English, Hindi, German, French, and Spanish"));
  assert.ok(markup.includes("All file types"));
  assert.ok(markup.includes("Choose file"));
  assert.ok(!markup.includes("CLOUDINARY_API_SECRET"));
});

test("Media Library asset cards expose image previews, details, and confirmed-delete actions", () => {
  const record = {
    _id: "0123456789abcdef01234567",
    filename: "portrait.jpg",
    url: "https://res.cloudinary.com/demo/image/upload/portrait.jpg",
    mimeType: "image/jpeg",
    format: "jpg",
    resourceType: "image" as const,
    sizeBytes: 1200,
    width: 100,
    height: 100,
    altText: [{ language_id: "en" as const, altText: "Portrait" }],
  };
  const markup = renderToStaticMarkup(createElement(MediaAssetCard, {
    record,
    onDetails: () => undefined,
    onDelete: () => undefined,
  }));
  const detailMarkup = renderToStaticMarkup(createElement(MediaDetailDialog, {
    record,
    onClose: () => undefined,
  }));

  assert.ok(markup.includes("portrait.jpg"));
  assert.ok(markup.includes('alt="Portrait"'));
  assert.ok(markup.includes('aria-label="Delete portrait.jpg"'));
  assert.ok(markup.includes("Details"));
  assert.ok(detailMarkup.includes('role="dialog"'));
  assert.ok(detailMarkup.includes("Public ID"));
  assert.ok(detailMarkup.includes("100 × 100"));
});

test("PDF media details provide document information without an image preview", () => {
  const markup = renderToStaticMarkup(createElement(MediaDetailDialog, {
    record: {
      _id: "0123456789abcdef01234567",
      filename: "resume.pdf",
      url: "https://res.cloudinary.com/demo/raw/upload/resume.pdf",
      mimeType: "application/pdf",
      format: "pdf",
      resourceType: "raw",
      sizeBytes: 2400,
    },
    onClose: () => undefined,
  }));

  assert.ok(markup.includes("Open PDF"));
  assert.ok(markup.includes("resume.pdf"));
  assert.ok(!markup.includes("<img"));
});
