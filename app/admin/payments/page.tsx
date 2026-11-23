import {requireAdmin} from '@/lib/server/page-auth';
import Orders from '@/app/components/Orders';
export default async function Page(){await requireAdmin();return <Orders admin payments/>;}
