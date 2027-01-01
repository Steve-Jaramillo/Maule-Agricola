import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { toast } from 'react-hot-toast';
import { api } from '../services/api';

interface PrecioHistorico {
  id: number;
  fecha: string;
  producto: string;
  variedad?: string | null;
  calidad?: string | null;
  unidad: string;
  precio_promedio: number;
  volumen?: number | null;
}

type LoadingState = 'loading' | 'error' | 'forbidden' | 'success';

function HistorialPage() {
  const { producto } = useParams<{ producto: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PrecioHistorico[]>([]);
  const [state, setState] = useState<LoadingState>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const formatearPrecio = (precio: number): string => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(precio);
  };

  const formatearFecha = (fechaStr: string): string => {
    const fecha = new Date(fechaStr);
    return fecha.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'short',
    });
  };

  const formatearFechaCorta = (fechaStr: string): string => {
    const fecha = new Date(fechaStr);
    return fecha.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
    });
  };



  useEffect(() => {
    if (!producto) return;

    const fetchHistorial = async () => {
      setState('loading');
      try {
        const response = await api.get(`/precios/historico/${encodeURIComponent(producto)}`);
        setData(response.data);
        setState('success');
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'response' in err) {
          const axiosError = err as { response?: { status?: number; data?: { detail?: string } } };
          if (axiosError.response?.status === 401) {
            setState('error');
            toast.error('Tu sesión expiró. Vuelve a iniciar sesión.');
            setTimeout(() => navigate('/'), 1500);
            return;
          }
          if (axiosError.response?.status === 403) {
            setState('forbidden');
            return;
          }
          if (axiosError.response?.data?.detail) {
            setErrorMsg(axiosError.response.data.detail);
          } else {
            setErrorMsg('Error al cargar el historial');
          }
        } else {
          setErrorMsg('Error de conexión');
        }
        setState('error');
      }
    };

    fetchHistorial();
  }, [producto, navigate]);

  // KPIs
  const precioActual = data.length > 0 ? data[0].precio_promedio : 0;
  const promedioGeneral = data.length > 0
    ? data.reduce((acc, d) => acc + d.precio_promedio, 0) / data.length
    : 0;
  const minPrecio = data.length > 0 ? Math.min(...data.map(d => d.precio_promedio)) : 0;
  const maxPrecio = data.length > 0 ? Math.max(...data.map(d => d.precio_promedio)) : 0;
  const variacionPorcentual = data.length > 1
    ? ((data[0].precio_promedio - data[data.length - 1].precio_promedio) / data[data.length - 1].precio_promedio) * 100
    : 0;

  const dataForChart = data.map((item) => ({
    fecha: formatearFecha(item.fecha),
    fechaCorta: formatearFechaCorta(item.fecha),
    precio: item.precio_promedio,
    precioFormateado: formatearPrecio(item.precio_promedio),
    variedad: item.variedad || 'Sin especificar',
  }));

  // Paginación
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const paginatedData = data.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (!producto) return null;

  // Estados de UI
  if (state === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <svg className="animate-spin h-8 w-8 text-green-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-gray-500">Cargando historial...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center h-64 text-center p-4">
            <div className="text-red-600">
              <p className="font-medium">Error al cargar el historial</p>
              <p className="text-sm text-gray-500 mt-1">{errorMsg}</p>
              <button onClick={() => window.location.reload()} className="mt-3 text-green-600 hover:underline text-sm">
                Reintentar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col items-center justify-center h-64 p-6 text-center">
            <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-4 mx-auto">
              <svg className="w-10 h-10 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Historial exclusivo Premium</h3>
            <p className="text-gray-600 mb-4 max-w-xs">
              Accede al gráfico completo de evolución de precios y toma mejores decisiones de compra/venta.
            </p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Barra superior */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Volver"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Historial: {producto}</h1>
              <p className="text-sm text-gray-500">{data.length} registros históricos</p>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Precio actual</p>
            <p className="text-2xl font-bold text-green-700">{formatearPrecio(precioActual)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Promedio general</p>
            <p className="text-2xl font-bold text-green-700">{formatearPrecio(promedioGeneral)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Mín / Máx</p>
            <p className="text-xl font-bold text-green-700 flex items-center gap-1">
              <span>{formatearPrecio(minPrecio)}</span>
              <span className="text-gray-400">/</span>
              <span>{formatearPrecio(maxPrecio)}</span>
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Variación %</p>
            <p className={`text-2xl font-bold ${variacionPorcentual >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {variacionPorcentual >= 0 ? '+' : ''}{variacionPorcentual.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Gráfico */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm mb-6">
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={dataForChart} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis
                dataKey="fechaCorta"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => formatearPrecio(value)}
              />
              <Tooltip
                contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="precio"
                stroke="#16a34a"
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2, fill: '#16a34a' }}
                activeDot={{ r: 6, strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Tabla paginada */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Fecha</th>
                  <th className="hidden sm:table-cell px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Calidad</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Unidad</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Precio (CLP)</th>
                  <th className="hidden sm:table-cell px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Volumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedData.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{formatearFecha(item.fecha)}</td>
                    <td className="hidden sm:table-cell px-4 py-3 text-sm text-gray-500 capitalize">{item.calidad || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{item.unidad}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-green-700 text-right">{formatearPrecio(item.precio_promedio)}</td>
                    <td className="hidden sm:table-cell px-4 py-3 text-sm text-gray-500 text-right">{item.volumen ? item.volumen.toLocaleString('es-CL') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-sm text-gray-500">
                Página {currentPage} de {totalPages} · {data.length} registros
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Anterior
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default HistorialPage;