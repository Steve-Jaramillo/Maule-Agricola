import { useState, useEffect, useRef, FormEvent, KeyboardEvent } from 'react';
import { api } from '../services/api';

interface BuscadorProps {
  onSearch: (termino: string) => void;
  query: string;
  setQuery: (value: string) => void;
  loading: boolean;
}

function Buscador({ onSearch, query, setQuery, loading }: BuscadorProps) {
  const [sugerencias, setSugerencias] = useState<string[]>([]);
  const [showSugerencias, setShowSugerencias] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length > 0) {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      const timer = setTimeout(async () => {
        try {
          const response = await api.get<string[]>('/precios/sugerencias', {
            params: { q: query.trim() },
          });
          setSugerencias(response.data);
          setShowSugerencias(response.data.length > 0);
        } catch (err) {
          console.error('Error al obtener sugerencias:', err);
          setSugerencias([]);
          setShowSugerencias(false);
        }
      }, 300);
      setDebounceTimer(timer);
    } else {
      setSugerencias([]);
      setShowSugerencias(false);
    }

    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      if (inputRef.current && !inputRef.current.contains(event.target as Node) &&
          dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowSugerencias(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !showSugerencias) {
      e.preventDefault();
      onSearch(query);
    }
    if (e.key === 'Escape') {
      setShowSugerencias(false);
    }
  };

  const handleSuggestionClick = (sugerencia: string) => {
    setQuery(sugerencia);
    setShowSugerencias(false);
    onSearch(sugerencia);
  };

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-8">
          Encuentra los mejores precios del mercado
        </h2>
        <div className="relative">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onFocus={() => query.trim().length > 0 && sugerencias.length > 0 && setShowSugerencias(true)}
                placeholder="¿Qué producto buscas hoy?"
                className="flex-1 w-full px-6 py-4 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all placeholder-gray-400 disabled:bg-gray-50"
                disabled={loading}
                autoComplete="off"
              />
              {showSugerencias && sugerencias.length > 0 && (
                <div
                  ref={dropdownRef}
                  className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden"
                >
                  <ul className="py-2">
                    {sugerencias.map((sugerencia) => (
                      <li key={sugerencia}>
                        <button
                          type="button"
                          onClick={() => handleSuggestionClick(sugerencia)}
                          className="w-full px-6 py-3 text-left text-gray-700 hover:bg-green-50 hover:text-green-800 transition-colors focus:outline-none focus:bg-green-50"
                        >
                          {sugerencia}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-8 py-4 bg-green-600 text-white font-semibold text-lg rounded-xl hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Buscando...' : 'Buscar'}
            </button>
          </form>
        </div>
        <p className="mt-6 text-center text-gray-500 text-sm">
          Datos actualizados desde ODEPA - Región del Maule
        </p>
      </div>
    </section>
  );
}

export default Buscador;