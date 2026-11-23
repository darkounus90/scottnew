export type AccountRole = "customer" | "superadmin" | "viewer";

// Positive allowlist: unknown roles never inherit administrative access.
export function canAccessAdmin(role: unknown, write = false): boolean {
  return role === "superadmin" || (!write && role === "viewer");
}
export function accountDestination(role: unknown): "/admin" | "/cuenta" {
  return canAccessAdmin(role) ? "/admin" : "/cuenta";
}
export function accountLabel(role: AccountRole): string {
  return role === "customer" ? "Cliente" : role === "viewer"
    ? "Administrador · solo lectura" : "Administrador · acceso completo";
}
