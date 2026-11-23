import test from "node:test";
import assert from "node:assert/strict";
import { canAccessAdmin, accountDestination, accountLabel } from "../lib/account-access";
import { registrationSchema } from "../lib/validation";

test("public registration rejects role, status and identity injection", () => {
  const input = { name: "Cliente", email: "CLIENT@example.test", password: "sufficient password length" };
  assert.equal(registrationSchema.parse(input).email, "client@example.test");
  for (const extra of [{ role: "superadmin" }, { role: "viewer" }, { status: "active" }, { google_subject: "forged" }, { id: "forged" }])
    assert.equal(registrationSchema.safeParse({ ...input, ...extra }).success, false);
  assert.equal(registrationSchema.safeParse({ ...input, password: "short" }).success, false);
});

test("customers and unknown roles cannot read or write administration", () => {
  for (const role of ["customer", "admin", "owner", "", undefined]) {
    assert.equal(canAccessAdmin(role), false);
    assert.equal(canAccessAdmin(role, true), false);
  }
});
test("administrators retain distinct internal read and write permissions", () => {
  assert.equal(canAccessAdmin("viewer"), true);
  assert.equal(canAccessAdmin("viewer", true), false);
  assert.equal(canAccessAdmin("superadmin", true), true);
});
test("general login chooses the destination and human account terminology", () => {
  assert.equal(accountDestination("customer"), "/cuenta");
  for (const role of ["viewer", "superadmin"] as const) {
    assert.equal(accountDestination(role), "/admin");
    assert.match(accountLabel(role), /^Administrador/);
  }
  assert.equal(accountLabel("customer"), "Cliente");
});
