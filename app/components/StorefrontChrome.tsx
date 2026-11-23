"use client";

import { usePathname } from "next/navigation";
import StoreHeader from "./StoreHeader";

export default function StorefrontChrome() {
  const pathname = usePathname();
  if (pathname === "/" || pathname.startsWith("/admin")) return null;

  return <div className="storefront-header"><StoreHeader current={pathname === "/carrito" ? "carrito" : "catalogo"} /></div>;
}
