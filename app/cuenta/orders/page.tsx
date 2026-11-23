import {redirect} from 'next/navigation';
import {session} from '@/lib/server/auth';
import Orders from '@/app/components/Orders';
export const metadata={title:'Mis pedidos',robots:{index:false,follow:false}};
export default async function Page(){if(!await session())redirect('/login');return <Orders/>;}
