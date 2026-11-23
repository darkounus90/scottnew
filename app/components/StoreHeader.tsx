/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Menu, ShoppingBag, UserRound, X } from "lucide-react";

export default function StoreHeader({ current = "inicio" }: { current?: "inicio" | "catalogo" | "carrito" }) {
  const pathname = usePathname();
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState({ open: false, path: pathname });
  const menuOpen = menu.open && menu.path === pathname;
  const closeMenu = () => setMenu({ open: false, path: pathname });
  const activePage = pathname === "/" ? "inicio" : pathname === "/productos" ? "catalogo" : pathname === "/carrito" ? "carrito" : undefined;

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu({ open: false, path: pathname });
        toggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, pathname]);

  return (
    <header className="ride-header" data-menu-open={menuOpen} data-current={current}>
      <a href="/" className="ride-brand" aria-label="El Pedalazo, inicio" onClick={closeMenu}>EL PEDALAZO<span>EL CICLISMO SE VIVE.</span></a>
      <div className="ride-header-actions">
        <a href="/login" className="ride-login" aria-label="Iniciar sesión" title="Iniciar sesión" onClick={closeMenu}><UserRound size={20} aria-hidden="true" /></a>
        <a href="/carrito" className="ride-cart" aria-label="Carrito" aria-current={activePage === "carrito" ? "page" : undefined} onClick={closeMenu}><ShoppingBag size={20} aria-hidden="true" /><span>Carrito</span></a>
        <button ref={toggleRef} type="button" className="ride-menu-toggle" aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"} aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenu({ open: !menuOpen, path: pathname })}>
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>
      <nav id={menuId} aria-label="Navegación principal" onClick={closeMenu}>
        <a href="/" aria-current={activePage === "inicio" ? "page" : undefined}>Inicio</a>
        <a href="/#destacados">Categorías</a>
        <a href="/productos" aria-current={activePage === "catalogo" ? "page" : undefined}>Catálogo <ArrowUpRight size={15} aria-hidden="true" /></a>
        <a href="/#contacto">Visítanos</a>
      </nav>
    </header>
  );
}
