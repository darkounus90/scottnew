import assert from "node:assert/strict";
import { whatsappConfigSchema } from "../lib/whatsapp-config";
import { test } from "node:test";
const valid = { enabled: false, greeting: "Hola", handoffMessage: "Consulta al equipo", businessHours: "" };
test("WhatsApp config validates lengths, booleans and rejects unexpected provider/catalog fields", () => {
  assert.deepEqual(whatsappConfigSchema.parse(valid), valid);
  for (const field of ["greeting", "handoffMessage"]) {
    assert.equal(whatsappConfigSchema.safeParse({ ...valid, [field]: "  " }).success, false);
    assert.equal(whatsappConfigSchema.safeParse({ ...valid, [field]: "a".repeat(1001) }).success, false);
  }
  assert.equal(whatsappConfigSchema.safeParse({ ...valid, businessHours: "a".repeat(501) }).success, false);
  assert.equal(whatsappConfigSchema.safeParse({ ...valid, enabled: "true" }).success, false);
  for (const field of ["token", "catalogUrl", "OPENAI_API_KEY", "WHATSAPP_BOT_API_TOKEN"])
    assert.equal(whatsappConfigSchema.safeParse({ ...valid, [field]: "unexpected" }).success, false);
  assert.equal(whatsappConfigSchema.safeParse({ enabled: true }).success, false);
});
