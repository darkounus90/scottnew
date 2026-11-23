import "./whatsapp.css";
import AdminWhatsApp from "@/app/components/AdminWhatsApp";
import { requireAdmin } from "@/lib/server/page-auth";
export default async function Page() {
  const user = await requireAdmin();
  return <AdminWhatsApp canWrite={user.role === "superadmin"} machineAccessConfigured={Boolean(process.env.WHATSAPP_BOT_API_TOKEN?.trim())}/>;
}
