"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link href="/" className="ride-brand" aria-label="El Pedalazo, inicio">EL PEDALAZO<span>EL CICLISMO SE VIVE.</span></Link>
          <p>El ciclismo se vive cuando sales a rodar.</p>
        </div>
        <nav className="site-footer-nav" aria-label="Enlaces del pie de página">
          <Link href="/">Inicio</Link>
          <Link href="/productos">Catálogo</Link>
          <Link href="/carrito">Carrito</Link>
          <Link href="/#contacto">Contacto</Link>
        </nav>
      </div>
      <div className="site-footer-bottom">
        <span>© {new Date().getFullYear()} El Pedalazo</span>
        <span>Hecho para salir a rodar.</span>
      </div>
    </footer>
  );
}