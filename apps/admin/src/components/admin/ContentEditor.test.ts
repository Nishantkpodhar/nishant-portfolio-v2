import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";

import { ContentEditor } from "./ContentEditor";

test("new content editor exposes all locale tabs and draft-only save behavior", () => {
  const markup = renderToStaticMarkup(createElement(ContentEditor, {
    resource: "skills",
    record: null,
    onClose: () => undefined,
    onSave: async () => undefined,
  }));

  for (const code of ["EN", "HI", "DE", "FR", "ES"]) assert.ok(markup.includes(code));
  assert.ok(markup.includes("Every language is edited independently."));
  assert.ok(markup.includes("Save draft"));
  assert.ok(!markup.includes("Publish this content"));
});

test("Project image editor can select an image independently for each locale", () => {
  const markup = renderToStaticMarkup(createElement(ContentEditor, {
    resource: "projects",
    record: null,
    onClose: () => undefined,
    onSave: async () => undefined,
  }));

  assert.ok(markup.includes("Choose from Media Library"));
  assert.ok(markup.includes("Image alternative text"));
  assert.ok(markup.includes('id="locale-tab-en"'));
  assert.ok(markup.includes('id="locale-tab-hi"'));
});

test("About editor targets existing localized section card images", () => {
  const markup = renderToStaticMarkup(createElement(ContentEditor, {
    resource: "about",
    record: null,
    onClose: () => undefined,
    onSave: async () => undefined,
  }));

  assert.ok(markup.includes("Card image target"));
  assert.ok(markup.includes("Add card items to this language"));
});
