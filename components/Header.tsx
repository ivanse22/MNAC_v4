import React, { useState, useEffect, useRef } from 'react';
import { Menu, User, WifiOff } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { UserRole } from '../types';
import { hapticService } from '../services/hapticService';
import { useAccessibility } from '../contexts/AccessibilityContext';
import AccessibilityQuickMenu from './AccessibilityQuickMenu';

interface HeaderProps {
  onOpenLeftMenu: () => void;
  onOpenRightMenu: () => void;
  role: UserRole;
  isVisible: boolean;
  isScrolled: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  onOpenLeftMenu, 
  onOpenRightMenu, 
  role,
  isVisible,
  isScrolled 
}) => {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isA11yMenuOpen, setIsA11yMenuOpen] = useState(false);
  const a11yWrapperRef = useRef<HTMLDivElement | null>(null);
  const a11yTriggerRef = useRef<HTMLButtonElement | null>(null);
  const { activeCount, hasActiveCustomizations } = useAccessibility();

  useEffect(() => {
    const handleStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  // Cerrar popover al navegar
  useEffect(() => {
    setIsA11yMenuOpen(false);
  }, [location.pathname]);

  // Cerrar popover con Escape o clic fuera
  useEffect(() => {
    if (!isA11yMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsA11yMenuOpen(false);
        a11yTriggerRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        a11yWrapperRef.current &&
        !a11yWrapperRef.current.contains(e.target as Node)
      ) {
        setIsA11yMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isA11yMenuOpen]);

  // Updated Styles: Warm Charcoal Glass
  const headerClasses = !isHome || isScrolled
    ? "bg-[#1F1F1F]/85 backdrop-blur-xl border-b border-mnac-secondary/10 text-mnac-secondary shadow-lg" 
    : "bg-gradient-to-b from-[#1F1F1F]/90 to-transparent text-mnac-secondary border-b border-transparent";

  const handleSkipToContent = () => {
    const main = document.getElementById('main-content');
    if (main) {
      main.focus();
      main.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  };

  const handleLogoClick = () => {
    hapticService.light();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.dispatchEvent(new Event('mnac-home-reset'));
  };

  const handleLeftMenu = () => {
    hapticService.medium();
    setIsA11yMenuOpen(false);
    onOpenLeftMenu();
  };

  const handleRightMenu = () => {
    hapticService.medium();
    setIsA11yMenuOpen(false);
    onOpenRightMenu();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleSkipToContent}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:bg-mnac-accent focus:text-white focus:px-4 focus:py-2.5 focus:rounded-full focus:shadow-lg focus:font-bold focus:text-xs focus:uppercase focus:tracking-wider"
      >
        Saltar al contenido principal
      </button>

      <header 
        className={`fixed top-0 w-full z-50 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] pt-safe ${headerClasses} ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}
      >
        {!isOnline && (
          <div className="absolute top-0 left-0 w-full bg-red-900/90 text-white text-[10px] font-bold uppercase tracking-widest text-center py-1 z-[60] animate-slide-up shadow-md flex items-center justify-center gap-2 border-b border-white/10" role="alert">
             <WifiOff size={12} />
             <span>Modo Offline Activado</span>
          </div>
        )}

        <div className={`max-w-[1920px] mx-auto px-6 pb-2 ${!isOnline ? 'mt-4' : ''} transition-all duration-300`}>
          <div className="flex justify-between items-center h-16 md:h-20 transition-colors duration-500">
            
            {/* Izquierda: Menú */}
            <button 
               type="button"
               onClick={handleLeftMenu}
               className="min-w-[44px] min-h-[44px] flex items-center gap-3 group active:scale-90 transition-transform p-2 -ml-2 hover:text-mnac-accent"
               aria-label="Abrir menú principal"
            >
               <div className="p-1 rounded-md">
                  <Menu size={28} strokeWidth={1.5} />
               </div>
               <span className="hidden md:block text-xs font-bold uppercase tracking-widest text-mnac-secondary">Menú</span>
            </button>

            {/* Centro: Logo */}
            <div className="absolute left-1/2 transform -translate-x-1/2 top-1/2 -translate-y-1/2 mt-[env(safe-area-inset-top)]">
              <Link 
                to="/" 
                onClick={handleLogoClick}
                className="flex flex-col items-center leading-none active:opacity-70 transition-opacity rounded-md px-2 py-1"
                aria-label="MNAC Inicio"
              >
                <span className="font-display font-extrabold text-2xl tracking-tighter text-mnac-secondary">MNAC</span>
              </Link>
            </div>

            {/* Derecha: Acceso Rápido Aa + Área Personal */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <div ref={a11yWrapperRef} className="relative">
                <button
                  ref={a11yTriggerRef}
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    setIsA11yMenuOpen((prev) => !prev);
                  }}
                  aria-label={
                    hasActiveCustomizations
                      ? `Ajustes de lectura y accesibilidad (${activeCount} activos)`
                      : 'Ajustes de lectura y accesibilidad'
                  }
                  aria-expanded={isA11yMenuOpen}
                  aria-haspopup="dialog"
                  data-pill-active={isA11yMenuOpen ? 'true' : undefined}
                  className={`relative min-w-[44px] min-h-[44px] px-2.5 rounded-full border flex items-center justify-center gap-1 text-xs font-bold tracking-tight transition-all active:scale-95 ${
                    isA11yMenuOpen
                      ? 'bg-mnac-accent border-mnac-accent text-white shadow-lg'
                      : hasActiveCustomizations
                      ? 'bg-mnac-surface/90 border-mnac-accent/70 text-white hover:border-mnac-accent'
                      : 'border-mnac-secondary/25 text-mnac-secondary hover:border-mnac-accent hover:text-white'
                  }`}
                >
                  <span aria-hidden="true" className="font-sans text-[13px] font-bold leading-none">
                    Aa
                  </span>
                  {hasActiveCustomizations && !isA11yMenuOpen && (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-mnac-accent shrink-0"
                    />
                  )}
                </button>

                {isA11yMenuOpen && (
                  <div className="fixed right-4 top-[calc(max(20px,env(safe-area-inset-top))+4.25rem)] sm:absolute sm:right-0 sm:top-[calc(100%+0.65rem)] z-[110]">
                    <AccessibilityQuickMenu
                      variant="popover"
                      onClose={() => {
                        setIsA11yMenuOpen(false);
                        a11yTriggerRef.current?.focus();
                      }}
                    />
                  </div>
                )}
              </div>

              <button 
                 type="button"
                 onClick={handleRightMenu}
                 className="min-w-[44px] min-h-[44px] flex items-center gap-3 group active:scale-90 transition-transform p-2 -mr-2 hover:text-mnac-accent"
                 aria-label="Abrir espacio personal"
              >
                 <span className="hidden md:block text-xs font-bold uppercase tracking-widest text-right text-mnac-secondary">
                    {role === 'teacher' ? 'Área Docente' : 'Mi Espacio'}
                 </span>
                 <div className="p-1.5 rounded-full border border-mnac-secondary/30 group-hover:border-mnac-accent transition-colors">
                    <User size={20} strokeWidth={2} />
                 </div>
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;