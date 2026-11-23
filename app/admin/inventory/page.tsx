import AdminInventory from "@/app/components/AdminInventory";
import { requireAdmin } from "@/lib/server/page-auth";
export default async function Page() { await requireAdmin(false); return <AdminInventory/>; }
