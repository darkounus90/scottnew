import { Search } from 'lucide-react';

interface SearchInputProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  placeholder?: string;
  className?: string;
}

export default function SearchInput({ 
  searchTerm, 
  setSearchTerm, 
  placeholder = "Buscar...", 
  className = "flex-1" 
}: SearchInputProps) {
  return (
    <div className={`${className} relative`}>
      <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 text-black/45 w-5 h-5" />
      <input
        type="search"
        aria-label="Buscar productos"
        placeholder={placeholder}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="catalog-search-input w-full bg-white border border-black/10 rounded-full px-12 py-3 text-[#252720] placeholder-black/45 focus:outline-none focus:border-black/40 focus:ring-2 focus:ring-black/10 transition-all"
      />
    </div>
  );
}