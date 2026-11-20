'use client';

import { useState, useEffect } from 'react';
import ProductListCliente from '@/app/components/ProductListCl';
import { getAllProducts, Product } from '@/firebase/products';
import { getAllCategories, Category } from '@/firebase/categories';
import { Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';
function CatalogPage() {
  const [productos, setProductos] = useState<Product[]>([]);
  const [categorias, setCategorias] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [productosData, categoriasData] = await Promise.all([
          getAllProducts(),
          getAllCategories()
        ]);
        setProductos(productosData);
        setCategorias(categoriasData);
      } catch (error) {
        console.error("Error fetching data:", error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudieron cargar los productos. Por favor intenta de nuevo más tarde.',
          background: '#0a0a0a',
          color: '#ffffff',
          confirmButtonColor: '#F59E0B',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);


  if (loading) {
    return (
      <main className="flex flex-col min-h-screen bg-pedal-bgMain">
        <div className="flex-grow flex flex-col items-center justify-center pt-32">
          <Loader2 className="w-12 h-12 text-pedal-primary-glow animate-spin mb-4" />
          <p className="text-white/60 animate-pulse font-syne">Preparando el catálogo...</p>
        </div>

      </main>
    );
  }

  return (
    <main className="flex flex-col min-h-screen bg-pedal-bgMain">
      <div className="flex-grow">
        <ProductListCliente productos={productos} categorias={categorias} />
      </div>

    </main>
  );
}

export default function Productos() {
  return <CatalogPage />;
}