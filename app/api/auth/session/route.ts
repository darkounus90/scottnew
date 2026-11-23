import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { cookieName, createSession, sameOrigin, session, HttpError } from "@/lib/server/auth";
import { body, handle, json } from "@/lib/server/http";
import { email } from "@/lib/validation";
import { throttleAuth } from "@/lib/server/auth-throttle";
import {
  hashPassword,
  newToken,
  tokenHash,
  verifyPassword,
} from "@/lib/password";
export const runtime = "nodejs";
const dummy = hashPassword(newToken());
export function GET() {
  return handle(async () => json({ user: await session() }));
}
export function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request);
    const input = z
      .object({ email, password: z.string().min(1).max(128) })
      .strict()
      .parse(await body(request));
    await throttleAuth(input.email);
    const result = await db().query("SELECT * FROM admins WHERE email=$1", [
      input.email,
    ]);
    const user = result.rows[0];
    const valid = await verifyPassword(
      input.password,
      user?.password_hash ?? (await dummy),
    );
    if (!valid || !user || user.status !== "active")
      throw new HttpError(401, "Correo o contraseña incorrectos.");
    await createSession(user.id);
    return json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    });
  });
}
export function DELETE(request: Request) {
  return handle(async () => {
    sameOrigin(request);
    const token = (await cookies()).get(cookieName)?.value;
    if (token)
      await db().query("DELETE FROM sessions WHERE token_hash=$1", [
        tokenHash(token),
      ]);
    (await cookies()).set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return json({ success: true });
  });
}
