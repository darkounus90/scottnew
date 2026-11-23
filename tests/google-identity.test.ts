import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, exportJWK, createLocalJWKSet, SignJWT } from "jose";
import { verifyGoogleIdentity } from "../lib/google-identity";

// Local signing keys test the verifier; these tokens are never sent to a live login endpoint.
test("Google verifier checks signatures, claims and authoritative email", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const keys = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: "test", alg: "RS256" }] });
  const base = { sub: "subject-test", nonce: "nonce-test", email: "admin@gmail.com", email_verified: true };
  const sign = (claims: Record<string, unknown> = {}, issuer = "https://accounts.google.com", aud: string | string[] = "test-client", expiry: number | string = "5m") =>
    new SignJWT({ ...base, ...claims }).setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuer(issuer).setAudience(aud).setIssuedAt().setExpirationTime(expiry).sign(privateKey);
  assert.deepEqual(await verifyGoogleIdentity(await sign(), "test-client", "nonce-test", keys),
    { subject: "subject-test", email: "admin@gmail.com" });
  assert.equal((await verifyGoogleIdentity(await sign({ email: "staff@example.test", hd: "example.test" }), "test-client", "nonce-test", keys)).email, "staff@example.test");
  for (const claims of [
    { nonce: "wrong" }, { nonce: undefined }, { email_verified: false }, { email_verified: "true" },
    { sub: "" }, { email: "staff@example.test" }, { email: "staff@example.test", hd: "other.test" },
    { email: "staff@gmail.com.evil.test" }, { azp: "other-client" },
  ]) await assert.rejects(() => sign(claims).then(token => verifyGoogleIdentity(token, "test-client", "nonce-test", keys)));
  await assert.rejects(() => sign({}, "https://evil.test").then(token => verifyGoogleIdentity(token, "test-client", "nonce-test", keys)));
  await assert.rejects(() => sign({}, undefined, "other-client").then(token => verifyGoogleIdentity(token, "test-client", "nonce-test", keys)));
  await assert.rejects(() => sign({}, undefined, ["test-client", "other-client"]).then(token => verifyGoogleIdentity(token, "test-client", "nonce-test", keys)));
  await assert.rejects(() => sign({}, undefined, undefined, 1).then(token => verifyGoogleIdentity(token, "test-client", "nonce-test", keys)));
  const other = await generateKeyPair("RS256");
  const forged = await new SignJWT(base).setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer("https://accounts.google.com").setAudience("test-client").setIssuedAt().setExpirationTime("5m").sign(other.privateKey);
  await assert.rejects(() => verifyGoogleIdentity(forged, "test-client", "nonce-test", keys));
});
