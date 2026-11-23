import { finishGoogle } from "@/lib/server/google-auth";
export const runtime = "nodejs";
export function GET(request: Request) { return finishGoogle(request); }
