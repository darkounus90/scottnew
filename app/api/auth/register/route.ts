import { randomUUID } from "node:crypto";
import { registrationSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/password";
import { transaction } from "@/lib/server/db";
import { createSession, sameOrigin, HttpError } from "@/lib/server/auth";
import { throttleAuth } from "@/lib/server/auth-throttle";
import { body, handle, json } from "@/lib/server/http";
export const runtime = "nodejs";

export function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request);
    const input = registrationSchema.parse(await body(request));
    await throttleAuth(input.email, "register:");
    const hashed = await hashPassword(input.password);
    const user = await transaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(731102)");
      const result = await client.query(
        `INSERT INTO admins(id,name,email,password_hash,role) VALUES($1,$2,$3,$4,'customer')
         ON CONFLICT(email) DO NOTHING RETURNING id,name,email,role,status`,
        [randomUUID(), input.name, input.email, hashed],
      );
      if (!result.rows[0]) throw new HttpError(409, "No se pudo crear la cuenta. Intenta iniciar sesión o usa otro correo.");
      await createSession(result.rows[0].id, client);
      return result.rows[0];
    });
    return json({ user }, 201);
  });
}
