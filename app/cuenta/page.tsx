import Link from "next/link";
import { redirect } from "next/navigation";
import { session } from "@/lib/server/auth";
import { canAccessAdmin } from "@/lib/account-access";
import Logout from "@/app/components/Logout";
export const metadata = { title: "Mi cuenta", robots: { index: false, follow: false } };
export default async function Account() {
  const user = await session();
  if (!user) redirect("/login");
  if (canAccessAdmin(user.role)) redirect("/admin");
  return <main className="min-h-screen bg-pedal-bgMain px-6 py-40 text-white">
    <section className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-white/20 bg-pedal-bgSurface p-8">
      <h1 className="font-syne text-4xl font-bold">Mi cuenta</h1>
      <p className="text-xl">Hola, {user.name}.</p>
      <dl className="space-y-3 text-white/80"><div><dt>Tipo de cuenta</dt><dd className="text-white">Cliente</dd></div><div><dt>Correo</dt><dd className="break-words text-white">{user.email}</dd></div></dl>
      <p className="text-white/70">Explora nuestras bicicletas, componentes y accesorios. Si necesitas ayuda para elegir, visítanos o contáctanos.</p>
      <div className="flex flex-wrap items-center gap-6"><Link href="/productos" className="rounded-lg bg-pedal-primary-glow px-5 py-3 font-bold text-black">Explorar catálogo</Link><Link href="/cuenta/orders" className="underline">Mis pedidos</Link><Link href="/#contacto" className="underline">Contactar la tienda</Link><Logout /></div>
    </section>
  </main>;
}
