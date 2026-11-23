'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, ChevronLeft, ChevronRight, SlidersHorizontal, SearchX } from 'lucide-react';
import Container from './Container';
import CategoryFilter from './CategoryFilter';
import SearchInput from './SearchInput';
import ProductCardCliente from './ProductCardCl';
import type { Product } from '@/lib/client';

const collections = [
  { name: 'MTB rígidas', file: '01-bicicletas-mtb-rigidas', query: 'MTB' },
  { name: 'Ruta', file: '02-bicicletas-ruta', query: 'ruta' },
  { name: 'Doble suspensión', file: '03-bicicletas-mtb-doble-suspension', query: 'doble suspensión' },
  { name: 'Infantiles', file: '04-bicicletas-infantiles', query: 'infantil' },
  { name: 'Transmisión', file: '05-grupos-transmision', query: 'transmisión' },
  { name: 'Suspensiones', file: '06-suspensiones', query: 'suspensión' },
  { name: 'Ropa', file: '07-ropa', query: 'ropa' },
  { name: 'Zapatillas', file: '08-zapatillas-ciclismo', query: 'zapatillas' },
  { name: 'Llantas', file: '09-llantas', query: 'llantas' },
];
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export default function ProductListCliente({ productos, categorias }: { productos: Product[]; categorias: { id: string; name: string }[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const params = useSearchParams();
  const requestedCategory = params.get('categoria') ?? '';
  const [selectedCategory, setCategory] = useState(categorias.some(c => c.name === requestedCategory) ? requestedCategory : 'all');
  const [searchTerm, setSearch] = useState(params.get('q') ?? '');
  const [currentPage, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const changeSearch = (value: string) => { setSearch(value); setPage(1); };
  const changeCategory = (value: string) => { setCategory(value); setPage(1); };
  const clear = () => { changeSearch(''); changeCategory('all'); };
  const filtered = useMemo(() => productos.filter(p =>
    (selectedCategory === 'all' || p.category === selectedCategory) &&
    normalize(`${p.title} ${p.description} ${p.category}`).includes(normalize(searchTerm))
  ), [productos, selectedCategory, searchTerm]);
  const pages = Math.ceil(filtered.length / 12);
  const page = Math.min(currentPage, Math.max(1, pages));
  const active = Boolean(searchTerm.trim()) || selectedCategory !== 'all';

  return (
    <div className="catalog-page catalog-refined"><Container>
      <div className="catalog-intro">
        <div><Link href="/" className="catalog-back">Inicio / Catálogo</Link><h1>Todo para tu<br className="catalog-title-break" /> próxima rodada.</h1><p>Bicicletas, equipo y repuestos. Encuentra por dónde empezar.</p></div>
        <a className="catalog-advice" href="https://wa.me/573114497589" target="_blank" rel="noreferrer">¿Necesitas ayuda para elegir?<span>Conversemos por WhatsApp <ArrowUpRight size={16} /></span></a>
      </div>

      <section className="catalog-collections" aria-labelledby="collections-title">
        <div className="catalog-section-label"><h2 id="collections-title">Explora por categoría</h2><div className="catalog-strip-controls"><button aria-label="Ver categorías anteriores" onClick={() => strip.current?.scrollBy({ left: -312, behavior: 'smooth' })}><ChevronLeft size={17} /></button><button aria-label="Ver más categorías" onClick={() => strip.current?.scrollBy({ left: 312, behavior: 'smooth' })}><ChevronRight size={17} /></button></div></div>
        <div className="catalog-collection-strip" ref={strip}>
          {collections.map(c => <button key={c.file} className="catalog-collection" aria-pressed={normalize(searchTerm) === normalize(c.query)} onClick={() => changeSearch(normalize(searchTerm) === normalize(c.query) ? '' : c.query)}>
            <div><Image src={`/images/colecciones/${c.file}.webp`} alt="" width={240} height={180} sizes="(max-width: 700px) 120px, 150px" style={{ objectFit: 'cover', objectPosition: c.query === 'zapatillas' ? 'center 53%' : 'center' }} /></div><span>{c.name}</span>
          </button>)}
        </div>
      </section>

      <section className="catalog-inventory" aria-labelledby="inventory-title">
        <div className="catalog-inventory-heading"><h2 id="inventory-title">{active ? 'Tu selección' : 'El catálogo'}</h2><span aria-live="polite">{filtered.length} {filtered.length === 1 ? 'producto' : 'productos'}</span></div>
        <div className="catalog-controls">
          <SearchInput searchTerm={searchTerm} setSearchTerm={changeSearch} placeholder="¿Qué estás buscando?" />
          <button className="catalog-refined-filter" aria-expanded={showFilters} aria-controls="catalog-filter-options" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={18} />Categorías{selectedCategory !== 'all' && <span className="catalog-filter-dot" />}</button>
        </div>
        {showFilters && <div id="catalog-filter-options" className="catalog-filters"><CategoryFilter categorias={categorias} selectedCategory={selectedCategory} setSelectedCategory={changeCategory} />{categorias.length === 0 && <p className="catalog-filter-note">Las categorías del inventario aparecerán cuando se publique el catálogo.</p>}</div>}
        {active && <div className="catalog-active-filters"><span>{selectedCategory !== 'all' ? selectedCategory : 'Todas las categorías'}{searchTerm && ` · “${searchTerm}”`}</span><button onClick={clear}>Limpiar selección</button></div>}

        {filtered.length ? <>
          <div className="catalog-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{filtered.slice((page - 1) * 12, page * 12).map(p => <ProductCardCliente key={p.id} producto={p} />)}</div>
          {pages > 1 && <nav className="catalog-pagination" aria-label="Páginas del catálogo"><div className="catalog-pagination-controls"><button aria-label="Página anterior" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={18} /></button><span>Página {page} de {pages}</span><button aria-label="Página siguiente" disabled={page === pages} onClick={() => setPage(page + 1)}><ChevronRight size={18} /></button></div></nav>}
        </> : <div className="catalog-empty-state">
          <div className="catalog-empty-symbol"><SearchX size={28} strokeWidth={1.4} /></div>
          <div><h3>{productos.length === 0 ? 'Estamos preparando el catálogo.' : 'No hay coincidencias por ahora.'}</h3><p>{productos.length === 0 ? 'Aún no hay productos publicados. Cuéntanos qué buscas y te ayudamos a consultar disponibilidad.' : 'Prueba con otro nombre o cambia la categoría para encontrar lo que buscas.'}</p><div className="catalog-empty-actions">{productos.length === 0 ? <a href="https://wa.me/573114497589" target="_blank" rel="noreferrer">Consultar por WhatsApp <ArrowUpRight size={17} /></a> : <button onClick={clear}>Ver todos los productos</button>}<Link href="/">Volver al inicio</Link></div></div>
        </div>}
      </section>
    </Container></div>
  );
}
