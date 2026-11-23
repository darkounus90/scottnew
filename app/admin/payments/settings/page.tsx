import {requireAdmin} from '@/lib/server/page-auth';
import Settings from '@/app/components/PaymentSettings';
export default async function Page(){await requireAdmin(true);return <Settings/>;}
