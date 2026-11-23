import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { hashPassword, newToken, tokenHash } from "../lib/password";
async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  if (!/^pedalazo_test_[a-f0-9]+$/.test(new URL(process.env.DATABASE_URL).pathname.slice(1)))
    throw new Error("Integration requires an isolated pedalazo_test_<hex> database. Use scripts/test-isolated.ts.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const base = process.env.TEST_BASE_URL || "http://localhost:3000",
    origin = new URL(base).origin;
  const ownerId = randomUUID(),
    viewerId = randomUUID(),
    suffix = randomUUID();
  const pass = newToken();
  const ownerEmail = `integration-${suffix}@example.test`,
    viewerEmail = `viewer-${suffix}@example.test`;
  const productIds: string[] = [],
    categoryIds: string[] = [],
    extraUsers: string[] = [];
  let owner = "",
    viewer = "";
  async function call(
    path: string,
    method = "GET",
    data?: unknown,
    cookie = "",
    expected = 200,
    customOrigin = origin,
  ) {
    const res = await fetch(base + path, {
      method,
      redirect: "manual",
      headers: {
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" ? { Origin: customOrigin } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    assert.equal(
      res.status,
      expected,
      `${method} ${path}: ${await res.clone().text()}`,
    );
    return res;
  }
  const getJson = async (path: string, cookie = "") =>
    (await call(path, "GET", undefined, cookie)).json();
  try {
    const cliEmail = `cli-${suffix}@example.test`;
    execFileSync(
      process.execPath,
      ["--import", "tsx", "scripts/create-admin.ts"],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          ADMIN_EMAIL: cliEmail,
          ADMIN_NAME: "Integration CLI fixture",
          ADMIN_PASSWORD: pass,
        },
        stdio: "pipe",
      },
    );
    const cli = await pool.query("SELECT id,role FROM admins WHERE email=$1", [
      cliEmail,
    ]);
    assert.equal(cli.rows[0].role, "superadmin");
    extraUsers.push(cli.rows[0].id);
    await pool.query("UPDATE admins SET status='disabled' WHERE email=$1", [
      cliEmail,
    ]);
    const hash = await hashPassword(pass);
    for (const [id, email, role] of [
      [ownerId, ownerEmail, "superadmin"],
      [viewerId, viewerEmail, "viewer"],
    ])
      await pool.query(
        "INSERT INTO admins(id,email,name,password_hash,role)VALUES($1,$2,$3,$4,$5)",
        [id, email, "Integration fixture", hash, role],
      );
    await call("/admin", "GET", undefined, "", 307);
    await call("/admin/products", "GET", undefined, "", 307);
    await call("/admin/login");
    await call("/login");
    await call("/cuenta", "GET", undefined, "", 307);
    const registration = { name: "Cliente de prueba", email: `customer-${suffix}@example.test`, password: pass };
    await call("/api/auth/register", "POST", { ...registration, role: "superadmin" }, "", 400);
    await call("/api/auth/register", "POST", registration, "", 403, "https://evil.example");
    const registered = await call("/api/auth/register", "POST", registration, "", 201);
    const customerUser = (await registered.json()).user;
    extraUsers.push(customerUser.id);
    assert.equal(customerUser.role, "customer");
    assert.equal("password_hash" in customerUser, false);
    let customer = registered.headers.get("set-cookie")!.split(";")[0];
    assert.equal((await getJson("/api/auth/session", customer)).user.role, "customer");
    await call("/api/auth/register", "POST", registration, "", 409);
    await call("/api/auth/session", "DELETE", undefined, customer);
    const customerLogin = await call("/api/auth/session", "POST", { email: registration.email, password: pass });
    customer = customerLogin.headers.get("set-cookie")!.split(";")[0];
    await call("/cuenta", "GET", undefined, customer);
    const exampleId = randomUUID();
    for (const page of ["/admin", "/admin/products", "/admin/categories", "/admin/users", "/admin/products/newProduct", "/admin/categories/newCategory"]) {
      const denied = await call(page, "GET", undefined, customer, 307);
      assert.equal(denied.headers.get("location"), "/cuenta");
    }
    for (const resource of ["products", "categories", "users"]) {
      for (const method of ["GET", "POST", "PATCH", "DELETE"])
        await call(`/api/admin/${resource}${["PATCH", "DELETE"].includes(method) ? "/" + exampleId : ""}`, method, method === "GET" ? undefined : {}, customer, 403);
      await call(`/api/admin/${resource}/${exampleId}`, "GET", undefined, customer, 403);
    }
    await call(`/api/admin/products/${exampleId}/stock`, "POST", {}, customer, 403);
    await call("/api/admin-upload", "POST", {}, customer, 403);
    const invalidGoogle = await call("/api/auth/google/callback?state=bad&code=bad", "GET", undefined, "", 303);
    assert.equal(invalidGoogle.headers.get("location"), "/login?google=invalid_flow");
    await call(`/api/admin/users/${customerUser.id}`, "DELETE", undefined, customer, 403);
    await call("/api/admin/products", "GET", undefined, "", 401);
    await call("/api/catalog/products", "POST", {}, "", 405);
    await call(
      "/api/auth/session",
      "POST",
      { email: ownerEmail, password: pass },
      "",
      403,
      "https://evil.example",
    );
    const login = await call("/api/auth/session", "POST", {
      email: ownerEmail,
      password: pass,
    });
    const setCookie = login.headers.get("set-cookie") || "";
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=lax/i);
    owner = setCookie.split(";")[0];
    const viewerLogin = await call("/api/auth/session", "POST", {
      email: viewerEmail,
      password: pass,
    });
    viewer = (viewerLogin.headers.get("set-cookie") || "").split(";")[0];
    await call("/api/admin/products", "GET", undefined, viewer);
    await call("/api/admin/users", "GET", undefined, viewer, 403);
    await call(
      "/api/admin/categories",
      "POST",
      { name: "forbidden" },
      viewer,
      403,
    );
    await call(
      "/api/admin/categories",
      "POST",
      { name: "csrf" },
      owner,
      403,
      "https://evil.example",
    );
    await call(
      "/api/admin/products",
      "POST",
      { title: "bad", stock: -1 },
      owner,
      400,
    );
    const category = await (
      await call(
        "/api/admin/categories",
        "POST",
        { name: `Integration ${suffix}`, description: "test only" },
        owner,
        201,
      )
    ).json();
    categoryIds.push(category.id);
    const product = {
      title: "Integration fixture",
      description: "test only",
      price: 120,
      stock: 5,
      category: category.id,
      images: [],
      status: "published",
    };
    const created = await (
      await call("/api/admin/products", "POST", product, owner, 201)
    ).json();
    productIds.push(created.id);
    assert.ok(
      (await getJson("/api/catalog/products")).some(
        (p: { id: string }) => p.id === created.id,
      ),
    );
    await Promise.all(
      Array.from({ length: 5 }, () =>
        call(
          `/api/admin/products/${created.id}/stock`,
          "POST",
          { delta: -1, reason: "Integration concurrency check" },
          owner,
        ),
      ),
    );
    await call(
      `/api/admin/products/${created.id}/stock`,
      "POST",
      { delta: -1, reason: "Must reject negative" },
      owner,
      409,
    );
    assert.equal(
      (await getJson(`/api/admin/products/${created.id}`, owner)).stock,
      0,
    );
    const history = await getJson(`/api/admin/inventory?product=${created.id}`, viewer);
    assert.equal(history.total, 5);
    assert.equal(history.movements.length, 5);
    assert.ok(history.movements.every((m: { productId: string; previousStock: number; resultingStock: number; reason: string }) => m.productId === created.id && m.previousStock - m.resultingStock === 1 && m.reason === "Integration concurrency check"));
    await call("/api/admin/inventory", "GET", undefined, "", 401);
    await call("/api/admin/inventory", "GET", undefined, customer, 403);
    await call("/api/admin/inventory?product=invalid", "GET", undefined, viewer, 400);
    await call(`/api/admin/products/${created.id}/stock`, "POST", { delta: 1, reason: "forbidden" }, viewer, 403);
    await call("/admin/inventory", "GET", undefined, viewer);
    await call("/admin/clients", "GET", undefined, viewer, 307);
    await call("/admin/inventory", "GET", undefined, customer, 307);
    await call(
      `/api/admin/products/${created.id}`,
      "PATCH",
      { ...product, stock: 0, status: "draft", expectedStock: 5 },
      owner,
      409,
    );
    await call(
      `/api/admin/products/${created.id}`,
      "PATCH",
      { ...product, stock: 0, status: "draft", expectedStock: 0 },
      owner,
    );
    assert.ok(
      !(await getJson("/api/catalog/products")).some(
        (p: { id: string }) => p.id === created.id,
      ),
    );
    await call(`/api/admin/products/${created.id}`, "DELETE", undefined, owner);
    assert.equal(
      (
        await pool.query("SELECT status FROM products WHERE id=$1", [
          created.id,
        ])
      ).rows[0].status,
      "archived",
    );
    await call(
      `/api/admin/categories/${category.id}`,
      "DELETE",
      undefined,
      owner,
    );
    assert.ok(
      !(await getJson("/api/catalog/categories")).some(
        (c: { id: string }) => c.id === category.id,
      ),
    );
    const newUser = await (
      await call(
        "/api/admin/users",
        "POST",
        {
          name: "Integration user",
          email: `extra-${suffix}@example.test`,
          password: pass,
          role: "viewer",
          status: "active",
        },
        owner,
        201,
      )
    ).json();
    extraUsers.push(newUser.id);
    await call(`/api/admin/users/${customerUser.id}`, "DELETE", undefined, owner);
    await call("/cuenta", "GET", undefined, customer, 307);
    assert.equal((await getJson("/api/auth/session", customer)).user, null);
    await call("/api/auth/session", "POST", { email: registration.email, password: pass }, "", 401);
    await call(`/api/admin/users/${viewerId}`, "DELETE", undefined, owner);
    await call("/api/admin/products", "GET", undefined, viewer, 401);
    // Session expiry is enforced against the database on every request.
    const expired = newToken();
    await pool.query(
      "INSERT INTO sessions(token_hash,user_id,expires_at)VALUES($1,$2,now()-interval '1 second')",
      [tokenHash(expired), ownerId],
    );
    await call(
      "/api/admin/products",
      "GET",
      undefined,
      `pedalazo_session=${expired}`,
      401,
    );
    const otherOwners = await pool.query(
      "SELECT count(*)::int AS count FROM admins WHERE status='active' AND role='superadmin' AND id<>$1",
      [ownerId],
    );
    if (otherOwners.rows[0].count === 0)
      await call(
        `/api/admin/users/${ownerId}`,
        "DELETE",
        undefined,
        owner,
        409,
      );
    // Missing Cloudinary configuration must be explicit, and permissions precede provider checks.
    await call("/api/admin-upload", "POST", {}, viewer, 401);
    if (!process.env.CLOUDINARY_API_SECRET)
      await call("/api/admin-upload", "POST", {}, owner, 503);
    const missingEmail = `missing-${suffix}@example.test`;
    for (let i = 0; i < 10; i++)
      await call(
        "/api/auth/session",
        "POST",
        { email: missingEmail, password: pass },
        "",
        401,
      );
    await call(
      "/api/auth/session",
      "POST",
      { email: missingEmail, password: pass },
      "",
      429,
    );
    await call("/api/auth/session", "DELETE", undefined, owner);
    await call("/api/admin/products", "GET", undefined, owner, 401);
    console.log(
      "Integration passed: customer registration/login, forged role rejection, customer denial on every admin page/API read/write/upload, Google invalid flow, redirects, auth, HttpOnly session, CSRF, viewer permissions, validation, catalog visibility, CRUD/archive, concurrent stock, disabled/expired sessions, last-superadmin guard, upload configuration and throttling.",
    );
  } finally {
    for (const id of productIds) {
      await pool.query("DELETE FROM inventory_movements WHERE product_id=$1", [
        id,
      ]);
      await pool.query("DELETE FROM products WHERE id=$1", [id]);
    }
    for (const id of categoryIds)
      await pool.query("DELETE FROM categories WHERE id=$1", [id]);
    const ids = [ownerId, viewerId, ...extraUsers];
    await pool.query("DELETE FROM sessions WHERE user_id=ANY($1::uuid[])", [
      ids,
    ]);
    await pool.query("DELETE FROM admins WHERE id=ANY($1::uuid[])", [ids]);
    for (const email of [
      ownerEmail,
      viewerEmail,
      `missing-${suffix}@example.test`,
    ])
      await pool.query("DELETE FROM login_attempts WHERE key=$1", [
        tokenHash(email),
      ]);
    await pool.end();
    console.log("Integration fixtures removed.");
  }
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Integration failed");
  process.exitCode = 1;
});
