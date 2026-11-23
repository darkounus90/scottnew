import { authorizeBot, readWhatsAppConfig } from "@/lib/server/whatsapp";
import { handle, json } from "@/lib/server/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return handle(async () => {
    authorizeBot(request);
    return json(await readWhatsAppConfig());
  });
}
