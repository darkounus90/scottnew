import { redirect } from "next/navigation";
import { session } from "@/lib/server/auth";
import { accountDestination } from "@/lib/account-access";
import LoginForm from "@/app/components/LoginForm";
export const metadata = { title: "Iniciar sesión", robots: { index: false, follow: false } };
export default async function Login() {
  const user = await session();
  if (user) redirect(accountDestination(user.role));
  return <LoginForm />;
}
