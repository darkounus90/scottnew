import Link from "next/link";
import { ArrowRight, MessageCircle, ShoppingBag } from "lucide-react";
import Container from "../components/Container";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compra por consulta",
  description: "El carrito en línea aún no está habilitado. Consulta disponibilidad y opciones de compra con El Pedalazo.",
  alternates: { canonical: "/carrito" },
  openGraph: {
    title: "Compra por consulta | El Pedalazo",
    description: "El carrito en línea aún no está habilitado. Consulta disponibilidad y opciones de compra con El Pedalazo.",
    url: "/carrito",
    locale: "es_CO",
    type: "website",
  },
};

export default function Carrito() {
  return (
    <main className="cart-page">
      <Container>
        <section className="cart-unavailable" aria-labelledby="cart-title">
          <ShoppingBag size={30} strokeWidth={1.5} aria-hidden="true" />
          <p className="catalog-eyebrow">EL PEDALAZO · PITALITO</p>
          <h1 id="cart-title">Compra por consulta</h1>
          <p>El carrito en línea aún no está habilitado. Consulta disponibilidad y opciones de compra directamente con el equipo.</p>
          <div className="cart-actions">
            <a href="https://wa.me/573114497589" target="_blank" rel="noreferrer"><MessageCircle size={17} /> Consultar por WhatsApp</a>
            <Link href="/productos">Explorar catálogo <ArrowRight size={17} /></Link>
          </div>
        </section>
      </Container>
    </main>
  );
}