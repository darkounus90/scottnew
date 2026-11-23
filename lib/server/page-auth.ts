import "server-only";
import { redirect } from "next/navigation";
import { session } from "./auth";
import { canAccessAdmin } from "../account-access";
export async function requireAdmin(write = false) {
  const user = await session();
  if (!user) redirect("/login");
  if (!canAccessAdmin(user.role)) redirect("/cuenta");
  if (write && user.role !== "superadmin") redirect("/admin");
  return user;
}
