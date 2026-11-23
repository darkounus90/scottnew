import { webhook } from '@/lib/server/orders';
import { handle } from '@/lib/server/http';
export const runtime = 'nodejs';
export const POST = (request: Request) => handle(() => webhook(request));
