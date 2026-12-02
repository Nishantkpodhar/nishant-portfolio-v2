import assert from "node:assert/strict";
import test from "node:test";

import { AdminAuthError, createAdminAuthApi } from "./adminAuthApi";

const user = {
  id: "0123456789abcdef01234567",
  email: "admin@example.com",
  displayName: "Portfolio Admin",
};

test("admin auth client sends login only to the same-origin BFF", async () => {
  let url = "";
  let init: RequestInit | undefined;
  const api = createAdminAuthApi(async (input, requestInit) => {
    url = String(input);
    init = requestInit;
    return Response.json({ success: true, data: { user } });
  });

  assert.deepEqual(await api.login(user.email, "secret-password"), user);
  assert.equal(url, "/admin/api/v1/auth/login");
  assert.equal(init?.method, "POST");
  assert.equal(init?.credentials, "same-origin");
  assert.equal(init?.cache, "no-store");
  assert.deepEqual(JSON.parse(String(init?.body)), {
    email: user.email,
    password: "secret-password",
  });
});

test("admin auth client validates responses and surfaces safe login failures", async () => {
  const invalid = createAdminAuthApi(async () =>
    Response.json({ success: true, data: { user: { id: "bad" } } }),
  );
  await assert.rejects(invalid.refresh(), (error: unknown) =>
    error instanceof AdminAuthError && error.statusCode === 502,
  );

  const denied = createAdminAuthApi(async () =>
    Response.json(
      { success: false, message: "Invalid email or password", code: "INVALID_CREDENTIALS" },
      { status: 401 },
    ),
  );
  await assert.rejects(denied.login(user.email, "wrong"), (error: unknown) =>
    error instanceof AdminAuthError &&
    error.statusCode === 401 &&
    error.message === "Invalid email or password",
  );
});

test("admin auth client sends logout through the session BFF", async () => {
  let url = "";
  const api = createAdminAuthApi(async (input) => {
    url = String(input);
    return Response.json({ success: true, data: null });
  });
  await api.logout();
  assert.equal(url, "/admin/api/v1/auth/logout");
});
