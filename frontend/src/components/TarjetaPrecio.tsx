import { useState } from 'react';
import HistorialPremium from './HistorialPremium';

interface TarjetaPrecioProps {
  producto: string;
  variedad?: string | null;
  calidad?: string | null;
  unidad: string;
  precio_promedio: number;
  fecha: string;
}

function TarjetaPrecio({ producto, variedad, calidad, unidad, precio_promedio, fecha }: TarjetaPrecioProps) {
  const [showPremiumAlert, setShowPremiumAlert] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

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
      month: '2-digit',
      year: 'numeric',
    });
  };

  const handleHistoryClick = () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-auth-modal'));
    } else {
      setShowHistory(true);
    }
  };

  const handleCloseHistory = () => {
    setShowHistory(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200 relative">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{producto}</h3>
          {variedad && (
            <p className="text-sm text-gray-500 capitalize">{variedad}</p>
          )}
        </div>
        <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
          {formatearFecha(fecha)}
        </span>
      </div>
      <div className="text-3xl font-bold text-green-700 mb-2">
        {formatearPrecio(precio_promedio)}
      </div>
      <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
        {calidad && <span className="capitalize">{calidad}</span>}
        <span>•</span>
        <span>{unidad}</span>
      </div>

      <button
        onClick={handleHistoryClick}
        className="w-full py-2 text-center text-sm font-medium text-green-600 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors flex items-center justify-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        Ver historial completo (Premium)
      </button>

      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={handleCloseHistory}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h3 className="text-lg font-semibold text-gray-900">Historial: {producto}</h3>
              <button
                onClick={handleCloseHistory}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Cerrar"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[calc(90vh-60px)]">
              <HistorialPremium producto={producto} onClose={handleCloseHistory} />
            </div>
          </div>
        </div>
      )}

      {showPremiumAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowPremiumAlert(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Función exclusiva para suscriptores</h3>
                <p className="text-sm text-gray-500">Ver historial completo de precios</p>
              </div>
            </div>
            <p className="text-gray-600 mb-6">
              ¡Hazte Premium por <strong className="text-green-700">$2.000/mes</strong> y accede al historial completo de todos los productos!
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowPremiumAlert(false)}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cerrar
              </button>
              <button
                onClick={() => {
                  setShowPremiumAlert(false);
                  window.dispatchEvent(new CustomEvent('open-auth-modal'));
                }}
                className="flex-1 py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Iniciar Sesión
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TarjetaPrecio;