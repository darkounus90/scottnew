import type { Metadata } from "next";
import "./globals.css";
import "./storefront.css";
import StorefrontChrome from "./components/StorefrontChrome";
import Footer from "./components/Footer";
import { Syne } from "next/font/google";

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.bikeclubpedalazo.online"),
  title: {
    default: "El Pedalazo | Bicicletas, accesorios y repuestos en Pitalito",
    template: "%s | El Pedalazo",
  },
  description: "Explora bicicletas, accesorios y repuestos en el catálogo de El Pedalazo, en Pitalito, Huila.",

  openGraph: {
    title: "El Pedalazo | Bicicletas, accesorios y repuestos en Pitalito",
    description: "Explora bicicletas, accesorios y repuestos en el catálogo de El Pedalazo, en Pitalito, Huila.",
    images: ["/images/hero-scott-collection-2026.png"],
    locale: "es_CO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "El Pedalazo | Bicicletas, accesorios y repuestos en Pitalito",
    description: "Explora bicicletas, accesorios y repuestos en el catálogo de El Pedalazo, en Pitalito, Huila.",
    images: ["/images/hero-scott-collection-2026.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CO">
      <body className={`${syne.variable} min-h-full flex flex-col`}>
        <StorefrontChrome />
        {children}
        <Footer />
      </body>
    </html>
  );
}
