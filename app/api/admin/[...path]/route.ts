import { adminApi } from "@/lib/server/catalog";
import { handle } from "@/lib/server/http";
export const runtime = "nodejs";
type Context = { params: Promise<{ path: string[] }> };
const route = (request: Request, context: Context) =>
  handle(async () => adminApi(request, (await context.params).path));
export { route as GET, route as POST, route as PATCH, route as DELETE };
