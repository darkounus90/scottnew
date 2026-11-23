import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { HttpError } from "./auth";
import type { WhatsAppConfig } from "../whatsapp-config";

const columns = 'enabled, greeting, handoff_message AS "handoffMessage", business_hours AS "businessHours"';
export async function readWhatsAppConfig(): Promise<WhatsAppConfig> {
  const result = await db().query<WhatsAppConfig>(`SELECT ${columns} FROM whatsapp_config WHERE id=true`);
  if (!result.rows[0]) throw new HttpError(503, "La configuración de WhatsApp no está disponible.");
  return result.rows[0];
}
export async function saveWhatsAppConfig(config: WhatsAppConfig): Promise<WhatsAppConfig> {
  const result = await db().query<WhatsAppConfig>(
    `UPDATE whatsapp_config SET enabled=$1, greeting=$2, handoff_message=$3, business_hours=$4, updated_at=now() WHERE id=true RETURNING ${columns}`,
    [config.enabled, config.greeting, config.handoffMessage, config.businessHours],
  );
  if (!result.rows[0]) throw new HttpError(503, "La configuración de WhatsApp no está disponible.");
  return result.rows[0];
}
export function authorizeBot(request: Request) {
  const token = process.env.WHATSAPP_BOT_API_TOKEN;
  if (!token?.trim()) throw new HttpError(503, "El acceso del bot no está configurado.");
  const authorization = request.headers.get("authorization") || "";
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  // Compare fixed-length digests so arbitrary supplied token lengths cannot throw.
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!match || !timingSafeEqual(digest(match[1]), digest(token)))
    throw new HttpError(401, "Credenciales del bot no válidas.");
}
