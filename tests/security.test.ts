import test from "node:test";
import assert from "node:assert/strict";
import {
  productSchema,
  categorySchema,
  userSchema,
  stockSchema,
} from "../lib/validation";
import {
  hashPassword,
  verifyPassword,
  tokenHash,
  newToken,
} from "../lib/password";
const product = {
  title: "Test",
  description: "",
  price: 100,
  stock: 0,
  category: "b0c1eb38-c81c-4cd2-a55a-c9c1c84d8a3f",
  images: [],
};
test("product validation rejects unsafe values and unknown fields", () => {
  assert.equal(productSchema.safeParse(product).success, true);
  for (const bad of [
    { stock: -1 },
    { stock: 0.5 },
    { price: 0 },
    { price: 1.001 },
    { price: Infinity },
    { category: "name" },
    { images: ["data:image/png;base64,abc"] },
    { images: ["javascript:alert(1)"] },
    { images: ["http://example.com/a.png"] },
    { createdBy: "forged" },
    { status: "anything" },
  ])
    assert.equal(
      productSchema.safeParse({ ...product, ...bad }).success,
      false,
      JSON.stringify(bad),
    );
});
test("category/user validation enforces roles, password length, and names", () => {
  assert.equal(categorySchema.safeParse({ name: "  " }).success, false);
  const user = {
    name: "Admin",
    email: "ADMIN@example.test",
    password: "long secure password",
    role: "superadmin",
  };
  assert.equal(userSchema.parse(user).email, "admin@example.test");
  assert.equal(userSchema.safeParse({ ...user, role: "owner" }).success, false);
  assert.equal(
    userSchema.safeParse({ ...user, password: "short" }).success,
    false,
  );
  assert.equal(
    stockSchema.safeParse({ delta: -1, reason: "Sale" }).success,
    true,
  );
  assert.equal(
    stockSchema.safeParse({ delta: 1.5, reason: "Sale" }).success,
    false,
  );
});
test("scrypt uses separate salts and verifies correctly", async () => {
  const hash = await hashPassword("test password with length");
  assert.notEqual(hash, await hashPassword("test password with length"));
  assert.equal(await verifyPassword("test password with length", hash), true);
  assert.equal(await verifyPassword("different", hash), false);
  assert.equal(await verifyPassword("anything", "malformed"), false);
  const token = newToken();
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.notEqual(tokenHash(token), token);
});
