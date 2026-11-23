import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db, transaction } from "./db";
import { cookieName, createSession, HttpError, type Admin } from "./auth";
import { hashPassword, newToken, tokenHash } from "../password";
import { randomUUID } from "node:crypto";
import { accountDestination } from "../account-access";
import { verifyGoogleIdentity } from "../google-identity";
import { isGoogleRequestOrigin } from "../google-request-origin";

export const flowCookie = "pedalazo_google_flow";
export function googleConfig() {
  const { APP_ORIGIN: origin, GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
  if (!origin || !clientId || !clientSecret) return null;
  try {
    const url = new URL(origin);
    if (url.origin !== origin || url.username || url.password ||
        (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" &&
          url.protocol === "http:" && url.hostname === "localhost"))) return null;
    return { origin, clientId, clientSecret, redirectUri: `${origin}/api/auth/google/callback` };
  } catch { return null; }
}
export function flowCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production" || process.env.APP_ORIGIN?.startsWith("https://") === true,
    sameSite: "lax" as const, path: "/api/auth/google", maxAge: 600 };
}
export function privateRedirect(location: string) {
  return new Response(null, { status: 303, headers: {
    Location: location, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  } });
}
export async function startGoogle(request: Request) {
  const config = googleConfig();
  if (!config) throw new HttpError(503, "Google no está configurado. Usa tu correo y contraseña.");
  if (!isGoogleRequestOrigin(request, config.origin) || request.headers.get("sec-fetch-site") === "cross-site")
    throw new HttpError(403, "Origen de solicitud no permitido.");
  const token = newToken(), state = newToken(), verifier = newToken(), nonce = newToken();
  const store = await cookies();
  const previous = store.get(flowCookie)?.value;
  await db().query("DELETE FROM google_login_flows WHERE expires_at<now() OR token_hash=$1", [tokenHash(previous ?? "")]);
  await db().query(`INSERT INTO google_login_flows(token_hash,state_hash,verifier,nonce,expires_at)
    VALUES($1,$2,$3,$4,now()+interval '10 minutes')`, [tokenHash(token), tokenHash(state), verifier, nonce]);
  store.set(flowCookie, token, flowCookieOptions());
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri,
    response_type: "code", scope: "openid email", state, nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256", prompt: "select_account" }).toString();
  return privateRedirect(url.toString());
}
export async function finishGoogle(request: Request) {
  const store = await cookies();
  const token = store.get(flowCookie)?.value;
  store.set(flowCookie, "", { ...flowCookieOptions(), maxAge: 0 });
  const fail = (reason: string) => privateRedirect(`/login?google=${reason}`);
  const params = new URL(request.url).searchParams;
  const state = params.get("state");
  // Reject before any network/database work when browser correlation is absent.
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !state || !/^[a-f0-9]{64}$/.test(state))
    return fail("invalid_flow");
  const config = googleConfig();
  if (!config) return fail("unavailable");
  if (!isGoogleRequestOrigin(request, config.origin)) return fail("invalid_flow");
  try {
    // DELETE RETURNING makes parallel callbacks/replays single use, including provider cancellation.
    const flow = (await db().query(`DELETE FROM google_login_flows WHERE token_hash=$1 AND expires_at>now()
      RETURNING state_hash,verifier,nonce`, [tokenHash(token)])).rows[0];
    if (!flow || !timingSafeEqual(Buffer.from(flow.state_hash), Buffer.from(tokenHash(state))))
      return fail("invalid_flow");
    if (params.has("error")) return fail("cancelled");
    const code = params.get("code");
    if (!code || code.length > 4096 || params.getAll("code").length !== 1 || params.getAll("state").length !== 1)
      return fail("invalid_flow");
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: config.clientId,
        client_secret: config.clientSecret, redirect_uri: config.redirectUri, code_verifier: flow.verifier }),
    });
    if (!response.ok) return fail("failed");
    const result = await response.json();
    if (typeof result.id_token !== "string") return fail("failed");
    const identity = await verifyGoogleIdentity(result.id_token, config.clientId, flow.nonce);
    const destination = await transaction(async (client) => {
      // Same lock as admin editing; prevents concurrent disable/email changes during issuance.
      await client.query("SELECT pg_advisory_xact_lock(731102)");
      let user = (await client.query<Admin & { google_subject: string | null }>(
        "SELECT id,email,name,role,status,google_subject FROM admins WHERE email=$1 FOR UPDATE", [identity.email])).rows[0];
      if (!user) {
        user = (await client.query<Admin & { google_subject: string | null }>(
          `INSERT INTO admins(id,email,name,password_hash,role,google_subject)
           VALUES($1,$2,$3,$4,'customer',$5) RETURNING id,email,name,role,status,google_subject`,
          [randomUUID(), identity.email, identity.email.split("@")[0], await hashPassword(newToken()), identity.subject],
        )).rows[0];
      }
      if (user.status !== "active" || (user.google_subject !== null && user.google_subject !== identity.subject))
        throw new HttpError(403, "Account not allowed");
      if (user.google_subject === null)
        await client.query("UPDATE admins SET google_subject=$2 WHERE id=$1", [user.id, identity.subject]);
      await createSession(user.id, client);
      return accountDestination(user.role);
    });
    return privateRedirect(destination);
  } catch (error) {
    // Never log codes, tokens, claims, credentials or upstream error bodies.
    console.error("Google login rejected", error instanceof Error ? error.name : "UnknownError");
    // A database COMMIT failure must not leave a newly issued browser cookie behind.
    store.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", maxAge: 0 });
    return fail("failed");
  }
}
