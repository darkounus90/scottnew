'use client';

import { useState, useEffect, useCallback } from 'react';
import ProductListCliente from '@/app/components/ProductListCl';
import { getAllProducts, getAllCategories, type Product, type Category } from '@/lib/client';

export default function Productos() {
  const [productos, setProductos] = useState<Product[]>([]);
  const [categorias, setCategorias] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const fetchData = useCallback(() => Promise.all([getAllProducts(), getAllCategories()])
    .then(([products, categories]) => {
      setProductos(products);
      setCategorias(categories);
    })
    .catch(() => setError(true))
    .finally(() => setLoading(false)), []);
  useEffect(() => { void fetchData(); }, [fetchData]);

  return <main className="catalog-main">
    {loading ? <div className="catalog-loading" role="status"><div className="catalog-loading-line" /><h1>Preparando el catálogo</h1><p>Buscando bicicletas, equipo y repuestos…</p></div> : error ? <div className="catalog-loading" role="alert"><h1>No pudimos cargar el catálogo.</h1><p>Revisa tu conexión y vuelve a intentarlo.</p><button className="catalog-refined-filter" onClick={() => { setLoading(true); setError(false); void fetchData(); }}>Intentar de nuevo</button></div> : <ProductListCliente productos={productos} categorias={categorias} />}
  </main>;
}
