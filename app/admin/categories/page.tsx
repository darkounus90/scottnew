import AdminPanel from "@/app/components/AdminPanel";
import { requireAdmin } from "@/lib/server/page-auth";
export default async function Page() {
  await requireAdmin(false);
  return <AdminPanel resource="categories" create={false} />;
}
