import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { newToken, tokenHash, hashPassword } from "../lib/password";
async function main() {
  if (!process.env.DATABASE_URL || !/^pedalazo_test_[a-f0-9]+$/.test(new URL(process.env.DATABASE_URL).pathname.slice(1)))
    throw new Error("WhatsApp integration requires the disposable database runner.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const base = process.env.TEST_BASE_URL!;
  const origin = new URL(base).origin;
  const ids: string[] = [];
  const cookies: Record<string, string> = {};
  async function call(path: string, expected: number, method = "GET", data?: unknown, cookie = "", extra: Record<string, string> = {}) {
    const res = await fetch(base + path, { method, redirect: "manual", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(data ? { "Content-Type": "application/json", Origin: origin } : {}), ...extra }, body: data ? JSON.stringify(data) : undefined });
    assert.equal(res.status, expected, `${method} ${path}: ${await res.clone().text()}`);
    return res;
  }
  try {
    for (const role of ["superadmin", "viewer", "customer"]) {
      const id = randomUUID(), token = newToken(); ids.push(id);
      await pool.query("INSERT INTO admins(id,email,name,password_hash,role) VALUES($1,$2,$3,$4,$5)", [id, `${id}@example.test`, "WhatsApp fixture", await hashPassword(newToken()), role]);
      await pool.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')", [tokenHash(token), id]);
      cookies[role] = `pedalazo_session=${token}`;
    }
    await call("/api/admin/whatsapp", 401);
    await call("/admin/whatsapp", 307);
    await call("/admin/whatsapp", 307, "GET", undefined, cookies.customer);
    await call("/api/admin/whatsapp", 403, "GET", undefined, cookies.customer);
    await call("/api/admin/whatsapp", 403, "PATCH", {}, cookies.customer);
    const initial = await (await call("/api/admin/whatsapp", 200, "GET", undefined, cookies.viewer)).json();
    assert.equal(initial.enabled, false);
    assert.deepEqual(Object.keys(initial).sort(), ["businessHours", "enabled", "greeting", "handoffMessage"]);
    for (const role of ["superadmin", "viewer"]) {
      const html = await (await call("/admin/whatsapp", 200, "GET", undefined, cookies[role])).text();
      assert.ok(html.includes("Sin conexión verificada"));
      assert.ok(html.includes('href="/admin/whatsapp"'));
      assert.equal(html.includes(process.env.WHATSAPP_BOT_API_TOKEN!), false);
    }
    const config = { enabled: true, greeting: "Hola ciclista", handoffMessage: "Te atiende el equipo", businessHours: "Lunes a viernes" };
    await call("/api/admin/whatsapp", 403, "PATCH", config, cookies.viewer);
    await call("/api/admin/whatsapp", 403, "PATCH", config, cookies.superadmin, { Origin: "https://evil.example" });
    await call("/api/admin/whatsapp", 403, "PATCH", config, cookies.superadmin, { Origin: "" });
    await call("/api/admin/whatsapp", 400, "PATCH", { ...config, token: "unwanted" }, cookies.superadmin);
    await call("/api/admin/whatsapp", 400, "PATCH", { ...config, greeting: " " }, cookies.superadmin);
    await call("/api/admin/whatsapp", 200, "PATCH", config, cookies.superadmin);
    assert.deepEqual(await (await call("/api/admin/whatsapp", 200, "GET", undefined, cookies.viewer)).json(), config);
    assert.equal((await pool.query("SELECT enabled,greeting FROM whatsapp_config WHERE id=true")).rows[0].greeting, config.greeting);
    await call("/api/bot/config", 401);
    for (const authorization of ["Basic anything", "Bearer bad", "Bearer a b", `Bearer ${"a".repeat(1000)}`])
      await call("/api/bot/config", 401, "GET", undefined, "", { Authorization: authorization });
    const response = await call("/api/bot/config", 200, "GET", undefined, "", { Authorization: `Bearer ${process.env.WHATSAPP_BOT_API_TOKEN}` });
    assert.match(response.headers.get("cache-control")!, /no-store/);
    assert.deepEqual(await response.json(), config);
    await call("/api/bot/config", 405, "POST", config, cookies.superadmin);
    await call("/api/admin/whatsapp", 200, "PATCH", { ...config, enabled: false }, cookies.superadmin);
    const disabled = await call("/api/bot/config", 200, "GET", undefined, "", { Authorization: `Bearer ${process.env.WHATSAPP_BOT_API_TOKEN}` });
    assert.equal((await disabled.json()).enabled, false);
    console.log("WhatsApp integration passed: persistent config, defaults, role isolation, CSRF, validation, exact machine contract, bearer auth, disable and no secrets in panel.");
  } finally {
    await pool.query("DELETE FROM sessions WHERE user_id=ANY($1::uuid[])", [ids]);
    await pool.query("DELETE FROM admins WHERE id=ANY($1::uuid[])", [ids]);
    await pool.end();
  }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "WhatsApp integration failed"); process.exitCode = 1; });
