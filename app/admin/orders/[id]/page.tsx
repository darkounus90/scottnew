import {requireAdmin} from '@/lib/server/page-auth';
import Orders from '@/app/components/Orders';
export default async function Page({params}:{params:Promise<{id:string}>}){await requireAdmin();return <Orders admin id={(await params).id}/>;}
