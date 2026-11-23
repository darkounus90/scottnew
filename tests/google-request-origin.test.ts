import { test } from "node:test";
import assert from "node:assert/strict";
import { isGoogleRequestOrigin } from "../lib/google-request-origin";

const origin = "https://www.bikeclubpedalazo.online";

test("OAuth accepts the public Host behind the internal HTTP proxy for start and callback", () => {
  for (const path of ["/api/auth/google", "/api/auth/google/callback?state=example"]) {
    assert.equal(isGoogleRequestOrigin(new Request(`http://0.0.0.0:3000${path}`, {
      headers: { host: "www.bikeclubpedalazo.online" },
    }), origin), true);
  }
});

test("OAuth rejects a foreign or missing Host even with spoofed forwarded headers", () => {
  for (const host of [null, "evil.example", "www.bikeclubpedalazo.online.evil.example", "www.bikeclubpedalazo.online:444"]) {
    const headers = new Headers({ "x-forwarded-host": "www.bikeclubpedalazo.online", "x-forwarded-proto": "https" });
    if (host) headers.set("host", host);
    assert.equal(isGoogleRequestOrigin(new Request(`${origin}/api/auth/google`, { headers }), origin), false);
  }
});

test("OAuth rejects an explicit foreign Origin and accepts the configured Origin", () => {
  for (const source of ["https://evil.example", "null", origin]) {
    assert.equal(isGoogleRequestOrigin(new Request("http://0.0.0.0:3000/api/auth/google", {
      headers: { host: "www.bikeclubpedalazo.online", origin: source },
    }), origin), source === origin);
  }
});
