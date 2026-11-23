import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Clock3, MapPin, Phone } from "lucide-react";
import StoreHeader from "./StoreHeader";

const destacados = [
  { label: "MTB rígidas", image: "/images/colecciones/01-bicicletas-mtb-rigidas.webp", href: "/productos?q=MTB" },
  { label: "Bicicletas de ruta", image: "/images/colecciones/02-bicicletas-ruta.webp", href: "/productos?q=ruta" },
  { label: "MTB doble suspensión", image: "/images/colecciones/03-bicicletas-mtb-doble-suspension.webp", href: "/productos?q=doble+suspensi%C3%B3n" },
  { label: "Bicicletas infantiles", image: "/images/colecciones/04-bicicletas-infantiles.webp", href: "/productos?q=infantil" },
  { label: "Grupos de transmisión", image: "/images/colecciones/05-grupos-transmision.webp", href: "/productos?q=transmisi%C3%B3n" },
  { label: "Suspensiones", image: "/images/colecciones/06-suspensiones.webp", href: "/productos?q=suspensi%C3%B3n" },
  { label: "Ropa", image: "/images/colecciones/07-ropa.webp", href: "/productos?q=ropa" },
  { label: "Zapatillas de ciclismo", image: "/images/colecciones/08-zapatillas-ciclismo.webp", href: "/productos?q=zapatillas" },
  { label: "Llantas", image: "/images/colecciones/09-llantas.webp", href: "/productos?q=llantas" },
];

const grupos = [
  { title: "Bicicletas", items: destacados.slice(0, 4) },
  { title: "Componentes", items: [destacados[4], destacados[5], destacados[8]] },
  { title: "Equipamiento", items: destacados.slice(6, 8) },
];

export default function HomeExperience() {
  return (
    <main className="ride-home">
      <section className="ride-hero" aria-labelledby="ride-title">
        <Image className="ride-photo" src="/images/pedalazo-showroom-hero.jpg" alt="Interior de la tienda El Pedalazo con bicicletas y exhibición Scott" fill priority sizes="100vw" />
        <div className="ride-shade" aria-hidden="true" />
        <StoreHeader />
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

      <section className="ride-featured ride-categories" id="destacados" aria-labelledby="featured-title">
        <div className="ride-section-head"><h2 id="featured-title">Nuestras categorías</h2><Link href="/productos" className="ride-text-link">Ver todo el catálogo <ArrowUpRight size={18} /></Link></div>
        <div className="ride-category-groups">
          {grupos.map((group) => (
            <section className={`ride-category-scene ride-category-scene--${group.title.toLowerCase()}`} key={group.title} aria-label={group.title}>
              <div className="ride-category-scene-photo"><Image src={group.items[0].image} alt="" fill sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 64vw" /></div>
              <div className="ride-category-scene-content">
                <h3>{group.title}</h3>
                <div className="ride-category-scene-links">
                  {group.items.map((item) => (
                    <Link href={item.href} className="ride-category-scene-link" key={item.label}>
                      <span>{item.label}</span><ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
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