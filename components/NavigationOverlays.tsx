import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  X, Ticket, ShoppingBag, Users, 
  Bookmark, LogOut, BrainCircuit, ChevronDown, 
  Accessibility, Calendar, User, Star, Map,
  Clock, Search, SlidersHorizontal, Sparkles, Type, Sun,
  LayoutGrid, ArrowRight, Instagram, Twitter, Facebook, ChevronRight
} from 'lucide-react';
import { UserRole } from '../types';
import { Link } from 'react-router-dom';
import MainMenu from './MainMenu';
import { useAccessibility, FontScaleLevel } from '../contexts/AccessibilityContext';
import { hapticService } from '../services/hapticService';

interface NavigationProps {
  side: 'left' | 'right';
  isOpen: boolean;
  onClose: () => void;
  role: UserRole;
  onLogout: () => void;
  savedCount: number;
  easyReading?: boolean;
  setEasyReading?: (value: boolean) => void;
  highContrast?: boolean;
  setHighContrast?: (value: boolean) => void;
}

const DRAWER_FONT_OPTIONS: { id: FontScaleLevel; label: string }[] = [
  { id: 'normal', label: 'A · 100%' },
  { id: 'large', label: 'A+ · 112%' },
  { id: 'xlarge', label: 'A++ · 125%' }
];

const NavigationOverlays: React.FC<NavigationProps> = ({ 
  side, isOpen, onClose, role, onLogout, savedCount
}) => {
  const {
    easyReading,
    toggleEasyReading,
    highContrast,
    toggleHighContrast,
    fontScale,
    setFontScale,
    reduceMotion,
    toggleReduceMotion
  } = useAccessibility();
  
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsActive(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setIsActive(false);
      const timer = window.setTimeout(() => setShouldRender(false), 290);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  if (side === 'left') {
    return <MainMenu isOpen={isOpen} onClose={onClose} />;
  }

  if (!shouldRender) return null;

  const getProfileInfo = () => {
    if (role === 'teacher') return { name: 'Laura Martínez', type: 'DOCENTE CERTIFICADO', icon: LayoutGrid };
    if (role === 'student') return { name: 'Carlos Ruíz', type: 'ESTUDIANTE', icon: BrainCircuit };
    return { name: 'Visitante', type: 'ENTRADA GENERAL', icon: Ticket };
  };
  
  const profile = getProfileInfo();
  const ProfileIcon = profile.icon;

  return (
    <div className={`fixed inset-0 z-[100] flex justify-end font-sans ${isActive ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      <div 
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          isActive ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      ></div>
      
      <div
        className={`relative w-full md:w-[400px] h-full bg-mnac-bg border-l border-mnac-secondary/10 flex flex-col text-mnac-secondary shadow-2xl overflow-hidden transition-transform duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isActive ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        
        <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] pointer-events-none mix-blend-overlay"></div>

        <div className="relative z-10 pt-safe px-8 pb-12 flex flex-col items-center border-b border-mnac-secondary/10">
           <div className="w-full flex justify-end mb-4">
              <button 
                type="button"
                onClick={onClose} 
                aria-label="Cerrar panel personal"
                className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-mnac-secondary/10 transition-colors group"
              >
                <X size={20} className="text-mnac-secondary/50 group-hover:text-mnac-secondary" />
              </button>
           </div>

           <div className="w-24 h-24 rounded-full border border-mnac-secondary/20 flex items-center justify-center mb-6 bg-mnac-surface relative group">
              <div className="absolute inset-0 rounded-full border border-mnac-secondary/10 scale-110 group-hover:scale-125 transition-transform duration-700"></div>
              <ProfileIcon size={32} strokeWidth={1} className="text-mnac-secondary group-hover:text-mnac-accent transition-colors" />
           </div>

           <h2 className="font-sans text-3xl font-bold tracking-tight text-mnac-secondary mb-2 text-center">
              {profile.name}
           </h2>
           <span className="font-mono text-[10px] text-mnac-secondary/60 uppercase tracking-[0.2em]">
              {profile.type}
           </span>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar relative z-10">
           
           <div className="px-8 py-8">
              <h3 className="font-mono text-[10px] text-mnac-secondary/40 uppercase tracking-[0.2em] mb-6 pl-1">
                 // MI ESPACIO
              </h3>
              
              <div className="flex flex-col">
                 {role === 'teacher' && (
                   <>
                     <MenuLink 
                        to="/collections" 
                        label="Mis Colecciones" 
                        onClose={onClose} 
                        icon={<LayoutGrid size={18} />} 
                     />
                     <MenuLink 
                        to="/network" 
                        label="Red Docente" 
                        onClose={onClose} 
                        icon={<Users size={18} />} 
                     />
                   </>
                 )}
                 
                 {role === 'student' && (
                   <>
                     <MenuLink 
                        to="/saved" 
                        label="Mis Favoritos" 
                        meta={`${savedCount}`} 
                        onClose={onClose} 
                        icon={<Bookmark size={18} />} 
                     />
                     <MenuLink 
                        to="/badges" 
                        label="Logros & XP" 
                        onClose={onClose} 
                        icon={<BrainCircuit size={18} />} 
                     />
                   </>
                 )}

                 {role === 'visitor' && (
                   <MenuLink 
                      to="/tickets" 
                      label="Mis Tickets" 
                      onClose={onClose} 
                      icon={<Ticket size={18} />} 
                   />
                 )}
              </div>
           </div>

           <div className="px-8 pb-12">
              <h3 className="font-mono text-[10px] text-mnac-secondary/40 uppercase tracking-[0.2em] mb-5 pl-1 border-t border-mnac-secondary/10 pt-8">
                 // ACCESIBILIDAD
              </h3>

              {/* Escala tipográfica A / A+ / A++ */}
              <div className="mb-4 pb-5 border-b border-mnac-secondary/10">
                 <span className="block text-xs font-semibold text-mnac-secondary mb-2.5">
                    Tamaño de letra
                 </span>
                 <div
                    role="radiogroup"
                    aria-label="Tamaño de letra"
                    data-segmented-pill="true"
                    className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-mnac-surface border border-mnac-secondary/15"
                 >
                    {DRAWER_FONT_OPTIONS.map((opt) => {
                       const active = fontScale === opt.id;
                       return (
                          <button
                             key={opt.id}
                             type="button"
                             role="radio"
                             aria-checked={active}
                             data-pill-active={active ? 'true' : undefined}
                             onClick={() => {
                                hapticService.light();
                                setFontScale(opt.id);
                             }}
                             className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors ${
                                active
                                   ? 'bg-mnac-accent text-white shadow-md'
                                   : 'text-mnac-secondary/75 hover:text-white'
                             }`}
                          >
                             {opt.label}
                          </button>
                       );
                    })}
                 </div>
              </div>
              
              <div className="space-y-0">
                  <DrawerSwitch
                     icon={<Type size={18} />}
                     label="Lectura Fácil"
                     sublabel="Tipografía clara y textos sencillos"
                     checked={easyReading}
                     onToggle={() => {
                        hapticService.medium();
                        toggleEasyReading();
                     }}
                  />

                  <DrawerSwitch
                     icon={<Sun size={18} />}
                     label="Alto Contraste"
                     sublabel=" Contraste máximo WCAG AAA"
                     checked={highContrast}
                     onToggle={() => {
                        hapticService.medium();
                        toggleHighContrast();
                     }}
                  />

                  <DrawerSwitch
                     icon={<Sparkles size={18} />}
                     label="Calma Sensorial"
                     sublabel="Reducir animaciones y parallax"
                     checked={reduceMotion}
                     onToggle={() => {
                        hapticService.medium();
                        toggleReduceMotion();
                     }}
                  />
              </div>
           </div>
        </div>

        <div className="p-8 border-t border-mnac-secondary/10 bg-mnac-bg relative z-10 pb-safe">
           <button 
             onClick={onLogout} 
             className="w-full flex justify-between items-center group"
           >
              <span className="font-mono text-xs text-mnac-secondary/60 group-hover:text-mnac-accent uppercase tracking-[0.2em] transition-colors">
                 {role === 'visitor' ? 'Volver al Inicio' : 'Cerrar Sesión'}
              </span>
              <LogOut size={16} className="text-mnac-secondary/60 group-hover:text-mnac-accent transition-colors" />
           </button>
        </div>

      </div>
    </div>
  );
};

const MenuLink = ({ to, label, meta, onClose, icon }: { to: string, label: string, meta?: string, onClose: () => void, icon: React.ReactNode }) => (
  <Link 
    to={to} 
    onClick={onClose}
    className="flex justify-between items-center py-5 border-b border-mnac-secondary/10 group active:opacity-50 transition-all"
  >
     <div className="flex items-center gap-4">
        <div className="text-mnac-secondary/50 group-hover:text-mnac-secondary transition-colors">
           {React.cloneElement(icon as React.ReactElement<any>, { strokeWidth: 1.5 })}
        </div>
        <span className="font-sans text-lg text-mnac-secondary font-medium group-hover:pl-2 transition-all duration-300">
           {label}
        </span>
     </div>
     
     <div className="flex items-center gap-3">
        {meta && (
           <span className="font-mono text-xs text-mnac-accent">
              [{meta}]
           </span>
        )}
        <ChevronRight size={16} className="text-mnac-secondary/30 group-hover:text-mnac-accent transition-colors" />
     </div>
  </Link>
);

const DrawerSwitch = ({
  icon,
  label,
  sublabel,
  checked,
  onToggle
}: {
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  checked: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className="w-full min-h-[58px] flex justify-between items-center gap-3 py-4 border-b border-mnac-secondary/10 group text-left transition-colors"
  >
    <div className="flex items-start gap-4 min-w-0">
      <span
        className={`mt-0.5 shrink-0 transition-colors ${
          checked ? 'text-mnac-accent' : 'text-mnac-secondary/50 group-hover:text-mnac-secondary'
        }`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <span className="block font-sans text-base text-mnac-secondary font-medium">
          {label}
        </span>
        <span className="block text-xs text-mnac-secondary/60 leading-snug mt-0.5">
          {sublabel.trim()}
        </span>
      </div>
    </div>

    <div className="flex items-center gap-2.5 shrink-0">
      <span
        className={`font-mono text-[10px] uppercase tracking-widest transition-colors ${
          checked ? 'text-mnac-accent font-bold' : 'text-mnac-secondary/50'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
      <span
        aria-hidden="true"
        data-pill-active={checked ? 'true' : undefined}
        className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'bg-mnac-accent border-mnac-accent'
            : 'bg-white/10 border-mnac-secondary/25'
        }`}
      >
        <span
          data-switch-thumb={checked ? 'checked' : 'unchecked'}
          className={`inline-block h-4 w-4 transform rounded-full transition-transform duration-200 ${
            checked ? 'translate-x-5 bg-white' : 'translate-x-1 bg-mnac-secondary'
          }`}
        />
      </span>
    </div>
  </button>
);

export default NavigationOverlays;