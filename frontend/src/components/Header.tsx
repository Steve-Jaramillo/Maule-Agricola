import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import AuthModal from './AuthModal';

interface UserPayload {
  sub: string;
  rol: string;
  exp: number;
}

function decodeToken(token: string): UserPayload | null {
  try {
    const payload = token.split('.')[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function Header() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<UserPayload | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    setIsLoggedIn(!!token);
    if (token) {
      const decoded = decodeToken(token);
      setUser(decoded);
    }

    const handleOpenAuthModal = () => {
      setShowAuthModal(true);
    };

    const handleSessionExpired = () => {
      setIsLoggedIn(false);
      setUser(null);
      setIsMenuOpen(false);
    };

    window.addEventListener('open-auth-modal', handleOpenAuthModal);
    window.addEventListener('session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('open-auth-modal', handleOpenAuthModal);
      window.removeEventListener('session-expired', handleSessionExpired);
    };
  }, []);

  const handleAuthSuccess = () => {
    const token = localStorage.getItem('access_token');
    setIsLoggedIn(true);
    if (token) {
      setUser(decodeToken(token));
    }
    setShowAuthModal(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    setIsLoggedIn(false);
    setUser(null);
    setIsMenuOpen(false);
    toast.success('Sesión cerrada.');
    navigate('/');
  };

  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      if (menuButtonRef.current && !menuButtonRef.current.contains(event.target as Node) &&
          menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen]);

  return (
    <header className="bg-green-900 text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <span className="text-2xl font-bold tracking-tight">🌱 Maule Agrícola</span>
          </div>
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  ref={menuButtonRef}
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="px-4 py-2 text-sm font-medium text-white hover:bg-green-800 rounded-lg transition-colors flex items-center gap-2"
                >
                  Mi Cuenta
                  <svg className={`w-4 h-4 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isMenuOpen && (
                  <div
                    ref={menuRef}
                    className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50 animate-in fade-in-20"
                  >
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{user?.sub || 'Usuario'}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.sub || ''}</p>
                    </div>
                    <div className="px-4 py-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-600 uppercase">Rol</span>
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                        user?.rol === 'premium' || user?.rol === 'admin'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {user?.rol === 'premium' || user?.rol === 'admin' ? 'Premium' : 'Free'}
                      </span>
                    </div>
                    <div className="border-t border-gray-100">
                      <button
                        onClick={handleLogout}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Cerrar Sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 text-sm font-medium text-white hover:bg-green-800 rounded-lg transition-colors"
                >
                  Iniciar Sesión
                </button>
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 text-sm font-medium bg-white text-green-900 hover:bg-green-50 rounded-lg transition-colors"
                >
                  Registrarse
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </header>
  );
}

export default Header;