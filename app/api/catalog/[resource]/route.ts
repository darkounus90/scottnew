import { catalog } from "@/lib/server/catalog";
import { handle } from "@/lib/server/http";
export const runtime = "nodejs";
export function GET(
  _request: Request,
  context: { params: Promise<{ resource: string }> },
) {
  return handle(async () => catalog((await context.params).resource));
}
