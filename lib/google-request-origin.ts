// Caddy preserves the public Host; Next's request URL uses the internal listener.
// Trust only the explicitly configured authority, never forwarded host/proto headers.
export function isGoogleRequestOrigin(request: Request, origin: string): boolean {
  const expected = new URL(origin);
  const host = request.headers.get("host");
  if (!host || host.toLowerCase() !== expected.host.toLowerCase()) return false;
  const sourceOrigin = request.headers.get("origin");
  return sourceOrigin === null || sourceOrigin === expected.origin;
}
