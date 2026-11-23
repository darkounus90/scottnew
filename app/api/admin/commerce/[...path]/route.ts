import { commerceApi } from '@/lib/server/orders';
import { handle } from '@/lib/server/http';
export const runtime='nodejs';
type Context={params:Promise<{path:string[]}>};
const route=(request:Request,context:Context)=>handle(async()=>commerceApi(request,(await context.params).path,true));
export {route as GET,route as POST,route as PATCH};
