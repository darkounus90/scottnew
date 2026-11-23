import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";
import { randomBytes, randomUUID } from "node:crypto";
import { userSchema } from "../lib/validation";
import { hashPassword } from "../lib/password";
async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const generated = !process.env.ADMIN_PASSWORD;
  const input = userSchema.parse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password:
      process.env.ADMIN_PASSWORD || randomBytes(24).toString("base64url"),
    role: "superadmin",
    status: "active",
  });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(731102)");
    await client.query(
      "INSERT INTO admins(id,name,email,password_hash,role,status) VALUES($1,$2,$3,$4,$5,$6)",
      [
        randomUUID(),
        input.name,
        input.email,
        await hashPassword(input.password),
        input.role,
        input.status,
      ],
    );
    await client.query("COMMIT");
    console.log("Superadmin created.");
    if (generated)
      console.log(
        `Store this generated password securely; it is displayed only once: ${input.password}`,
      );
  } catch {
    await client.query("ROLLBACK");
    console.error(
      "Admin creation failed. Check migration, connection and unique email.",
    );
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}
main().catch(() => {
  console.error("Configuration invalid or service unavailable.");
  process.exitCode = 1;
});
