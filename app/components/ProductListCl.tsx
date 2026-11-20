'use client';

import { useState, useEffect, useMemo } from 'react';
import Container from './Container';
import { useSearchParams } from 'next/navigation';
import CategoryFilter from "./CategoryFilter";
import SearchInput from "./SearchInput";
import ProductCardCliente from "./ProductCardCl";

import { Product } from '@/firebase/products';

interface ProductListClienteProps {
  productos: Product[];
  categorias: { id: string; name: string }[];
}

import { Filter, ChevronLeft, ChevronRight } from "lucide-react";

export default function ProductListCliente({ productos, categorias }: ProductListClienteProps) {
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get('categoria') ?? '';
  const requestedQuery = searchParams.get('q') ?? '';
  const [selectedCategory, setSelectedCategory] = useState<string>(categorias.some((category) => category.name === requestedCategory) ? requestedCategory : 'all');
  const [searchTerm, setSearchTerm] = useState<string>(requestedQuery);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Reset pagination when filters change.
  useEffect(() => {
    const reset = window.setTimeout(() => setCurrentPage(1), 0);
    return () => window.clearTimeout(reset);
  }, [selectedCategory, searchTerm]);

  // Filtrar productos
  const filteredProducts = useMemo(() => {
    return productos.filter(producto => {
      const matchesCategory = selectedCategory === 'all' || producto.category === selectedCategory;
      const matchesSearch = producto.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           producto.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [productos, selectedCategory, searchTerm]);

  // Paginación
  const totalPages = Math.ceil(filteredProducts.length / 12);
  const startIndex = (currentPage - 1) * 12;
  const endIndex = startIndex + 12;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  // Funciones de navegación
  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="catalog-page"><Container>
        <div className="catalog-heading">
          <p className="catalog-eyebrow">EL PEDALAZO · PITALITO</p>
          <h1>Encuentra lo que necesitas</h1>
          <p>Explora bicicletas, accesorios y repuestos disponibles en el catálogo.</p>
        </div>


        <div className="catalog-controls">
          <div className="flex-1">
            <SearchInput 
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              placeholder="Buscar bicicletas, accesorios y repuestos..."
            />
          </div>
          <button
            aria-label={selectedCategory !== 'all' ? `Categoría: ${selectedCategory}` : 'Filtros'}
            title={selectedCategory !== 'all' ? `Categoría: ${selectedCategory}` : 'Filtros'}
            onClick={() => setShowFilters(!showFilters)}
            className={`catalog-filter-toggle flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
              showFilters || selectedCategory !== 'all'
                ? 'bg-pedal-primary-glow text-black'
                : 'bg-white/5 text-white/70 hover:bg-white/10 border border-white/10'
            }`}
          >
            <Filter size={20} />
            <span className="catalog-filter-label">{selectedCategory !== 'all' ? `Categoría: ${selectedCategory}` : 'Filtros'}</span>
          </button>
        </div>


        {showFilters && (
          <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-300">
            <CategoryFilter 
              categorias={categorias}
              selectedCategory={selectedCategory}
              setSelectedCategory={(cat) => {
                setSelectedCategory(cat);

                if (window.innerWidth < 768) setShowFilters(false);
              }}
            />
          </div>
        )}


        {filteredProducts.length === 0 ? (
          <div className="catalog-empty">
            <p>
              No encontramos lo que buscas.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchTerm('');
              }}

            >
              Limpiar todos los filtros
            </button>
          </div>
        ) : (
          <>
            <div className="catalog-results-count">{filteredProducts.length} {filteredProducts.length === 1 ? 'producto' : 'productos'}</div>
            <div className="catalog-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
              {currentProducts.map((producto) => (
                <ProductCardCliente
                  key={producto.id}
                  producto={producto}

                />
              ))}
            </div>

            {/* Paginación Refinada */}
        {totalPages > 1 && (
              <div className="flex flex-col items-center gap-6 mt-16">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-20 hover:bg-white/10 transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>

                  <div className="flex gap-2">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                      const isCurrent = currentPage === page;
                      // Lógica para mostrar solo algunas páginas si hay muchas
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`w-12 h-12 rounded-xl font-bold transition-all ${
                              isCurrent
                                ? 'bg-pedal-primary-glow text-black shadow-lg shadow-pedal-primary-glow/20'
                                : 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (
                        page === currentPage - 2 ||
                        page === currentPage + 2
                      ) {
                        return <span key={page} className="text-white/20 self-end mb-3">...</span>;
                      }
                      return null;
                    })}
                  </div>

                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-20 hover:bg-white/10 transition-colors"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
                
                <p className="text-white/30 text-sm font-medium">
                  Página {currentPage} de {totalPages} <span className="mx-2">•</span> {filteredProducts.length} productos en total
                </p>
              </div>
            )}
          </>
        )}
    </Container></div>
  );
}