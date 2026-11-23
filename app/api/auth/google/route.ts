import { startGoogle } from "@/lib/server/google-auth";
import { handle } from "@/lib/server/http";
export const runtime = "nodejs";
export function GET(request: Request) { return handle(() => startGoogle(request)); }
