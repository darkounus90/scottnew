import { googleConfig } from "@/lib/server/google-auth";
import { json } from "@/lib/server/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET() { return json({ enabled: googleConfig() !== null }); }
