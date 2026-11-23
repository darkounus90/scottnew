import AdminPanel from "@/app/components/AdminPanel";
import { requireAdmin } from "@/lib/server/page-auth";
export default async function Page() {
  await requireAdmin(true);
  return <AdminPanel resource="categories" create={true} />;
}
