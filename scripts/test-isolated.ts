import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";
import { randomBytes } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { rm } from "node:fs/promises";

async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  const source = new URL(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);
  const name = `pedalazo_test_${randomBytes(8).toString("hex")}`;
  const pool = new Pool({ connectionString: source.toString() });
  const created = !process.env.TEST_DATABASE_URL;
  let server: ChildProcess | undefined;
  try {
    // No schema or fixture writes ever target the configured application database.
    if (created) await pool.query(`CREATE DATABASE "${name}"`);
    const target = new URL(source); if (created) target.pathname = `/${name}`;
    const socket = createServer();
    socket.listen(0, "127.0.0.1"); await once(socket, "listening");
    const address = socket.address();
    if (!address || typeof address === "string") throw new Error("No test port");
    const port = address.port;
    await new Promise<void>((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));
    const base = `http://localhost:${port}`;
    const env = { ...process.env, DATABASE_URL: target.toString(), APP_ORIGIN: base,
      GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", CLOUDINARY_API_SECRET: "", TEST_BASE_URL: base,
      BOLD_MODE: "", BOLD_IDENTITY_KEY: "", BOLD_WEBHOOK_SECRET: "", PAYMENT_PROOFS_DIR: process.env.TMPDIR+"/pedalazo-proofs-"+name,
      WHATSAPP_BOT_API_TOKEN: randomBytes(32).toString("hex") };
    async function run(args: string[]) {
      const child = spawn(process.execPath, args, { env, stdio: "inherit" });
      const [code] = await once(child, "exit");
      if (code !== 0) throw new Error(`Test subprocess failed (${code})`);
    }
    await run(["--import", "tsx", "scripts/migrate.ts"]);
    await run(["--import", "tsx", "scripts/migrate.ts"]);
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env, stdio: "inherit" });
    let ready = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      if (server.exitCode !== null) throw new Error("Test server exited");
      try { if ((await fetch(`${base}/api/auth/google/config`)).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    if (!ready) throw new Error("Test server did not become ready");
    await run(["--import", "tsx", "scripts/integration-test.ts"]);
    await run(["--import", "tsx", "scripts/whatsapp-integration-test.ts"]);
    await run(["--import", "tsx", "scripts/orders-integration-test.ts"]);
    const stopped = once(server, "exit"); server.kill("SIGTERM"); await stopped;
    await rm(env.PAYMENT_PROOFS_DIR,{recursive:true,force:true});
    env.WHATSAPP_BOT_API_TOKEN = "";
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env, stdio: "inherit" });
    let unconfigured = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      if (server.exitCode !== null) throw new Error("Unconfigured test server exited");
      try {
        const response = await fetch(`${base}/api/bot/config`);
        if (response.status === 503 && (await response.json()).error === "El acceso del bot no está configurado.") { unconfigured = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    if (!unconfigured) throw new Error("Missing bot token did not fail closed with 503");
    console.log("WhatsApp missing-token restart passed: 503, fail closed.");
    console.log("Isolated database integration passed; configured application database untouched.");
  } finally {
    if (server && server.exitCode === null) { const stopped = once(server, "exit"); server.kill("SIGTERM"); await stopped; }
    if (created) { await pool.query(`DROP DATABASE "${name}" WITH (FORCE)`); console.log("Disposable test database removed."); }
    await pool.end();
  }
}
main().catch(() => { console.error("Isolated integration failed. Check the non-secret subprocess output or database CREATE DATABASE permission."); process.exitCode = 1; });
