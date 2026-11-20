import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Image src="/images/logo-pedalazo-completo.svg" alt="El Pedalazo" width={180} height={60} className="site-footer-logo" />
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