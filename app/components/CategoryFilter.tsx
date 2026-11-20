interface Categoria {
  id: string;
  name: string;
}

interface CategoryFilterProps {
  categorias: Categoria[];
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
}

export default function CategoryFilter({ 
  categorias, 
  selectedCategory, 
  setSelectedCategory 
}: CategoryFilterProps) {
  return (
    <div className="catalog-filter-panel">
      <div className="flex justify-between items-center mb-3">
        <h3 className="catalog-filter-title">Filtrar por categoría</h3>
        <button
          onClick={() => setSelectedCategory('all')}
          className="catalog-filter-clear"
        >
          Limpiar filtros
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`catalog-filter-option ${
            selectedCategory === 'all'
            ? 'is-selected'
            : ''
          }`}
        >
          Todos
        </button>
        {categorias.map((categoria) => (
          <button
            key={categoria.id}
            onClick={() => setSelectedCategory(categoria.name)}
            className={`catalog-filter-option ${
              selectedCategory === categoria.name
              ? 'is-selected'
              : ''
            }`}
          >
            {categoria.name}
          </button>
        ))}
      </div>
    </div>
  );
}