import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { newToken, tokenHash } from "../password";
import type { PoolClient } from "pg";
import { canAccessAdmin, type AccountRole } from "../account-access";

// Both password and Google issue the same hashed-token, 12-hour local session.
export async function createSession(userId: string, client?: PoolClient) {
  const connection = client ?? db();
  const token = newToken();
  await connection.query("DELETE FROM sessions WHERE expires_at<now()");
  await connection.query(
    "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '12 hours')",
    [tokenHash(token), userId],
  );
  const store = await cookies();
  const previous = store.get(cookieName)?.value;
  if (previous) await connection.query("DELETE FROM sessions WHERE token_hash=$1", [tokenHash(previous)]);
  store.set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 43200,
  });
}
export const cookieName = "pedalazo_session";
export type Admin = {
  id: string;
  email: string;
  name: string;
  role: AccountRole;
  status: "active" | "disabled";
};
export async function session(): Promise<Admin | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const result = await db().query<Admin>(
    `SELECT a.id,a.email,a.name,a.role,a.status FROM sessions s JOIN admins a ON a.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND a.status='active'`,
    [tokenHash(token)],
  );
  return result.rows[0] ?? null;
}
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function authorize(write = false) {
  const user = await session();
  if (!user) throw new HttpError(401, "Inicia sesión para continuar.");
  if (!canAccessAdmin(user.role, write))
    throw new HttpError(403, "No tienes permisos para acceder a esta sección administrativa.");
  return user;
}
export function sameOrigin(request: Request) {
  const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
  if (
    request.headers.get("origin") !== expected ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    throw new HttpError(403, "Origen de solicitud no permitido.");
}
