"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bike, Home, Search, ShoppingBag } from "lucide-react";

export default function StorefrontChrome() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <>
      <header className="storefront-header">
        <Link href="/" aria-label="El Pedalazo, inicio" className="storefront-logo">
          <Image src="/images/logo-pedalazo-completo.svg" width={180} height={60} alt="El Pedalazo" priority className="storefront-logo-image" />
        </Link>
        <form className="storefront-search" role="search" action="/productos" method="get">
          <label className="sr-only" htmlFor="storefront-search-input">Buscar en El Pedalazo</label>
          <input id="storefront-search-input" name="q" placeholder="Buscar en el catálogo" />
          <button type="submit" aria-label="Buscar"><Search size={21} /></button>
        </form>
        <p className="storefront-context">Bicicletas, accesorios y repuestos para salir a rodar.</p>
      </header>


      <nav className="storefront-dock" aria-label="Navegación principal">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}><Home aria-hidden="true" /><span>Inicio</span></Link>
        <Link href="/productos" aria-current={pathname === "/productos" ? "page" : undefined}><Bike aria-hidden="true" /><span>Catálogo</span></Link>
        <Link href="/carrito" aria-current={pathname === "/carrito" ? "page" : undefined}><ShoppingBag aria-hidden="true" /><span>Carrito</span></Link>
      </nav>
    </>
  );
}