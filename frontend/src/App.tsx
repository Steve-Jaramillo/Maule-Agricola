import { useState, FormEvent } from 'react';
import { toast } from 'react-hot-toast';
import Header from './components/Header';
import Buscador from './components/Buscador';
import TarjetaPrecio from './components/TarjetaPrecio';
import TarjetaSkeleton from './components/TarjetaSkeleton';
import { api } from './services/api';

interface Precio {
  id: number;
  producto: string;
  variedad?: string | null;
  calidad?: string | null;
  unidad: string;
  precio_promedio: number;
  fecha: string;
}

function App() {
  const [query, setQuery] = useState('');
  const [resultados, setResultados] = useState<Precio[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);

    try {
      const response = await api.get<Precio[]>('/precios/buscar', {
        params: { q: query.trim() },
      });
      setResultados(response.data);
    } catch (err) {
      console.error('Error al buscar precios:', err);
      toast.error('No se pudieron cargar los precios.');
      setResultados([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Buscador onSearch={handleSearch} query={query} setQuery={setQuery} loading={loading} />

        {loading && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <TarjetaSkeleton key={i} />
            ))}
          </div>
        )}

        {!loading && resultados.length === 0 && query && (
          <div className="mt-8 text-center text-gray-500 py-12">
            <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="mt-2 text-lg">No se encontraron precios para "{query}"</p>
            <p className="text-sm">Intenta con otro término de búsqueda</p>
          </div>
        )}

        {!loading && resultados.length > 0 && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {resultados.map((precio) => (
              <TarjetaPrecio
                key={precio.id}
                producto={precio.producto}
                variedad={precio.variedad}
                calidad={precio.calidad}
                unidad={precio.unidad}
                precio_promedio={precio.precio_promedio}
                fecha={precio.fecha}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;