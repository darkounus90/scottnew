import {redirect} from 'next/navigation';
import {session} from '@/lib/server/auth';
import Orders from '@/app/components/Orders';
export const metadata={title:'Detalle del pedido',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){if(!await session())redirect('/login');return <Orders id={(await params).id}/>;}
