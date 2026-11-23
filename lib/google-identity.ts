import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

// No email aliases or plus-address normalization: match the provisioned email exactly.
export async function verifyGoogleIdentity(
  token: string,
  audience: string,
  nonce: string,
  keys: JWTVerifyGetKey = googleKeys,
) {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience,
    requiredClaims: ["sub", "iat", "exp", "nonce", "email", "email_verified"],
    maxTokenAge: "10m",
  });
  if (
    payload.nonce !== nonce || payload.email_verified !== true ||
    typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 255 ||
    typeof payload.email !== "string" || payload.email.length > 254 ||
    (payload.azp !== undefined && payload.azp !== audience) ||
    (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== audience)
  ) throw new Error("Invalid Google identity");
  const email = payload.email.toLowerCase();
  const parts = email.split("@");
  const domain = parts[1];
  if (parts.length !== 2 || !parts[0] || !domain || /\s/.test(email))
    throw new Error("Invalid Google email");
  // Verified third-party email alone is insufficient for automatic account linking.
  if (domain !== "gmail.com" && domain !== "googlemail.com" &&
      (typeof payload.hd !== "string" || payload.hd.toLowerCase() !== domain))
    throw new Error("Google is not authoritative for this email");
  return { subject: payload.sub, email };
}
