import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Clock3, MapPin, Phone, ShoppingBag } from "lucide-react";

const destacados = [
  { label: "Bicicletas de montaña", image: "/images/featured-mtb.jpg", href: "/productos" },
  { label: "Bicicletas gravel y ruta", image: "/images/featured-gravel.jpg", href: "/productos" },
  { label: "Bicicletas eléctricas", image: "/images/featured-ebike.jpg", href: "/productos" },
  { label: "Accesorios para rodar", image: "/images/featured-ride.jpg", href: "/productos" },
];

export default function HomeExperience() {
  return (
    <main className="ride-home">
      <section className="ride-hero" aria-labelledby="ride-title">
        <Image className="ride-photo" src="/images/pedalazo-mountain-ride.jpg" alt="Ciclista recorriendo un sendero de montaña" fill priority sizes="100vw" />
        <div className="ride-shade" aria-hidden="true" />
        <header className="ride-header">
          <Link href="/" className="ride-brand" aria-label="El Pedalazo, inicio">EL PEDALAZO<span>EL CICLISMO SE VIVE.</span></Link>
          <nav aria-label="Navegación principal">
            <Link href="/" aria-current="page">Inicio</Link>
            <Link href="#destacados">Destacados</Link>
            <Link href="/productos">Catálogo <ArrowUpRight size={15} /></Link>
            <Link href="#contacto">Visítanos</Link>
          </nav>
          <Link href="/carrito" className="ride-cart" aria-label="Ver carrito"><ShoppingBag size={20} /><span>Carrito</span></Link>
        </header>
        <div className="ride-content">
          <p className="ride-eyebrow">BICICLETAS / ACCESORIOS / REPUESTOS</p>
          <h1 id="ride-title">SAL A<br />VIVIRLO.</h1>
          <div className="ride-intro">
            <p>Hay caminos que se entienden<br className="ride-desktop-break" /> solo cuando los ruedas.</p>
            <Link href="/productos" className="ride-cta">Explorar el catálogo <ArrowUpRight size={21} /></Link>
          </div>
        </div>
        <div className="ride-bottom"><a href="#destacados">Encuentra tu camino <ArrowDown size={16} /></a><span>EL PEDALAZO — CICLISMO</span></div>
      </section>

      <section className="ride-explore" id="explorar" aria-labelledby="explore-title">
        <div className="ride-explore-heading"><p>LA PRÓXIMA RODADA</p><h2 id="explore-title">Empieza con<br />lo que te mueve.</h2></div>
        <div className="ride-explore-copy"><p>Bicicletas, accesorios y repuestos para salir a rodar desde Pitalito.</p><Link href="/productos">Ver catálogo completo <ArrowUpRight size={21} /></Link></div>
      </section>

      <section className="ride-featured" id="destacados" aria-labelledby="featured-title">
        <div className="ride-section-head"><div><p className="ride-kicker">LO MÁS BUSCADO</p><h2 id="featured-title">Productos<br /><em>destacados.</em></h2></div><Link href="/productos" className="ride-text-link">Ver todo el catálogo <ArrowUpRight size={18} /></Link></div>
        <div className="ride-product-grid">
          {destacados.map((item) => (
            <Link href={item.href} className="ride-product-card" key={item.label}>
              <div className="ride-product-image"><Image src={item.image} alt="" width={800} height={900} className="ride-product-img" sizes="(max-width: 700px) 42vw, 25vw" /></div>
              <div className="ride-product-meta"><span>{item.label}</span><ArrowUpRight size={18} /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="ride-contact" id="contacto" aria-labelledby="contact-title">
        <div className="ride-contact-copy"><p className="ride-kicker">VEN A CONOCERNOS</p><h2 id="contact-title">Estamos en<br /><em>Pitalito.</em></h2><p className="ride-contact-lead">Pasa por la tienda, cuéntanos qué buscas y prepara tu próxima rodada.</p><div className="ride-contact-details"><p><MapPin size={18} /><span><strong>Dirección</strong>Carrera 5 #9-53<br />Pitalito, Huila</span></p><p><Clock3 size={18} /><span><strong>Horario</strong>Lunes a sábado: 8:00 a. m. – 7:00 p. m.<br />Domingos: 9:00 a. m. – 1:00 p. m.</span></p><p><Phone size={18} /><span><strong>Contacto</strong><a href="tel:+573114497589">+57 311 449 7589</a></span></p></div><a className="ride-contact-button" href="https://wa.me/573114497589" target="_blank" rel="noreferrer">Escribir por WhatsApp <ArrowUpRight size={18} /></a></div>
        <div className="ride-map"><iframe title="Ubicación de El Pedalazo en Pitalito" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d996.27!2d-76.03574!3d1.85302!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e257f7312345%3A0xabcdef!2sCra.+5+%239-53%2C+Pitalito%2C+Huila!5e0!3m2!1ses!2sco!4v1" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
      </section>
    </main>
  );
}