import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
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

interface HistorialPremiumProps {
  producto: string;
  onClose: () => void;
}

function HistorialPremium({ producto, onClose }: HistorialPremiumProps) {
  const [data, setData] = useState<PrecioHistorico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    const fetchHistorial = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get<PrecioHistorico[]>(`/precios/historico/${encodeURIComponent(producto)}`);
        setData(response.data);
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'response' in err) {
          const axiosError = err as { response?: { status?: number; data?: { detail?: string } } };
          if (axiosError.response?.status === 401) {
            // El interceptor ya mostró el toast de sesión expirada
            onClose();
            return;
          }
          if (axiosError.response?.status === 403) {
            setError('premium_required');
          } else if (axiosError.response?.data?.detail) {
            setError(axiosError.response.data.detail);
          } else {
            setError('Error al cargar el historial');
          }
        } else {
          setError('Error de conexión');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchHistorial();
  }, [producto, onClose]);

  const dataForChart = data.map((item) => ({
    fecha: formatearFecha(item.fecha),
    fechaCorta: formatearFechaCorta(item.fecha),
    precio: item.precio_promedio,
    precioFormateado: formatearPrecio(item.precio_promedio),
    variedad: item.variedad || 'Sin especificar',
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-green-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-gray-500">Cargando historial...</p>
        </div>
      </div>
    );
  }

  if (error === 'premium_required') {
    return (
      <div className="flex flex-col items-center justify-center h-64 p-6 text-center">
        <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-4 mx-auto">
          <svg className="w-10 h-10 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 002-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Historial exclusivo Premium</h3>
        <p className="text-gray-600 mb-4 max-w-xs">
          Accede al gráfico completo de evolución de precios y toma mejores decisiones de compra/venta.
        </p>
        <button
          onClick={onClose}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          Entendido
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64 text-center p-4">
        <div className="text-red-600">
          <p className="font-medium">Error al cargar el historial</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
          <button onClick={onClose} className="mt-3 text-green-600 hover:underline text-sm">
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-80">
      <div className="mb-4">
        <h4 className="font-semibold text-gray-900">Evolución de precio: {producto}</h4>
        <p className="text-sm text-gray-500">{data.length} registros históricos</p>
      </div>
      <ResponsiveContainer width="100%" height="100%">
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
      <div className="mt-4 pt-4 border-t border-gray-100">
        <button
          onClick={onClose}
          className="w-full py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
        >
          Cerrar gráfico
        </button>
      </div>
    </div>
  );
}

export default HistorialPremium;