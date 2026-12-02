import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Navigation, X } from 'lucide-react';
import { ARTWORKS_DATA } from '../data/artworks';
import { buildCustomItinerary } from '../services/curatorialAiService';
import { hapticService } from '../services/hapticService';
import { gsap, prefersReducedMotion, pressSquash, releaseRebound } from '../lib/gsapMotion';

interface SavedRouteTrayProps {
  savedArtIds: string[];
}

const SavedRouteTray: React.FC<SavedRouteTrayProps> = ({ savedArtIds }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [dismissedAtCount, setDismissedAtCount] = useState<number | null>(null);
  const prevCountRef = useRef<number>(savedArtIds.length);

  // Si el usuario guarda una nueva obra, volver a mostrar la bandeja
  useEffect(() => {
    if (savedArtIds.length > prevCountRef.current) {
      setDismissedAtCount(null);
    }
    prevCountRef.current = savedArtIds.length;
  }, [savedArtIds.length]);

  const onEligibleRoute =
    location.pathname === '/collection' ||
    location.pathname === '/collection/explore' ||
    location.pathname === '/saved';

  const shouldShow =
    onEligibleRoute &&
    savedArtIds.length >= 2 &&
    dismissedAtCount !== savedArtIds.length;

  useEffect(() => {
    if (!shouldShow || !shellRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      shellRef.current,
      { y: 28, scale: 0.9, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.52, ease: 'back.out(1.4)' }
    );
  }, [shouldShow]);

  if (!shouldShow) return null;

  const savedArts = savedArtIds
    .map((id) => ARTWORKS_DATA.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const stackPreview = savedArts.slice(-3);
  const rotations = ['-7deg', '0deg', '7deg'];

  const handleBuildPersonalRoute = () => {
    hapticService.medium();
    const customTour = buildCustomItinerary(
      savedArts.map((a) => a.id),
      'Mi Ruta de Favoritas',
      `Recorrido personal con tus ${savedArts.length} obras seleccionadas, ordenado por plantas (P0 → P1).`
    );
    navigate('/tour/custom/play', { state: { customTour } });
  };

  return (
    <div className="fixed bottom-24 inset-x-0 z-[88] flex justify-center px-4 pointer-events-none">
      <div
        ref={shellRef}
        data-saved-tray-shell
        className="pointer-events-auto bg-[#111111]/95 backdrop-blur-2xl border border-white/16 rounded-full pl-2.5 pr-2 py-1.5 shadow-[0_18px_45px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center gap-3 will-change-transform"
      >
        {/* Pila abanico de miniaturas guardadas */}
        <div data-saved-tray-stack className="flex items-center -space-x-2.5 pl-0.5 shrink-0">
          {stackPreview.map((art, i) => (
            <img
              key={art.id}
              src={art.imageUrl}
              alt={art.title}
              style={{ transform: `rotate(${rotations[i] || '0deg'})` }}
              className="w-8 h-8 rounded-lg object-cover border border-white/30 shadow-md bg-mnac-surface"
            />
          ))}
        </div>

        {/* Contador */}
        <div className="min-w-0 pr-1">
          <span className="block text-xs font-semibold text-white whitespace-nowrap tabular-nums">
            {savedArts.length} guardadas
          </span>
          <span className="block text-[10px] text-mnac-textSecondary whitespace-nowrap">
            Listas para recorrer
          </span>
        </div>

        {/* CTA Convertir en Ruta */}
        <button
          type="button"
          onPointerDown={(e) => pressSquash(e.currentTarget)}
          onPointerUp={(e) => releaseRebound(e.currentTarget)}
          onPointerLeave={(e) => releaseRebound(e.currentTarget)}
          onClick={handleBuildPersonalRoute}
          className="px-3.5 py-2 rounded-full bg-mnac-accent text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_4px_14px_rgba(241,74,50,0.4)] shrink-0 will-change-transform"
        >
          <Navigation size={11} />
          <span>Mi Ruta</span>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticService.light();
            setDismissedAtCount(savedArtIds.length);
          }}
          aria-label="Ocultar bandeja"
          className="w-6 h-6 rounded-full hover:bg-white/10 text-mnac-textSecondary hover:text-white flex items-center justify-center shrink-0"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
};

export default SavedRouteTray;
