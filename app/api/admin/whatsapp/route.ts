import { authorize, sameOrigin } from "@/lib/server/auth";
import { body, handle, json } from "@/lib/server/http";
import { readWhatsAppConfig, saveWhatsAppConfig } from "@/lib/server/whatsapp";
import { whatsappConfigSchema } from "@/lib/whatsapp-config";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return handle(async () => {
    await authorize();
    return json(await readWhatsAppConfig());
  });
}
export async function PATCH(request: Request) {
  return handle(async () => {
    await authorize(true);
    sameOrigin(request);
    const config = whatsappConfigSchema.parse(await body(request));
    return json(await saveWhatsAppConfig(config));
  });
}
