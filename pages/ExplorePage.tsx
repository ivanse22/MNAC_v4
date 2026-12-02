import React, { useState, useMemo, useLayoutEffect, useRef, useCallback } from 'react';
import { UserRole } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import ArtCard from '../components/ArtCard';
import Footer from '../components/Footer';
import { ChevronDown, SlidersHorizontal, X, Check } from 'lucide-react';
import { hapticService } from '../services/hapticService';
import { gsap, Flip, prefersReducedMotion } from '../lib/gsapMotion';

interface ExplorePageProps {
  userRole: UserRole;
  savedArtIds: string[];
  onToggleSave: (id: string) => void;
}

const PERIOD_OPTIONS = ['Románico', 'Gótico', 'Renacimiento', 'Barroco', 'Realismo', 'Modernismo'];
const TECHNIQUE_KEYWORDS: Record<string, string[]> = {
  Óleo: ['óleo', 'lienzo', 'modernismo', 'realismo', 'barroco', 'renacimiento'],
  Fresco: ['mural', 'fresco', 'taüll'],
  Temple: ['retablo', 'oro', 'altar', 'madera', 'gótico'],
  Escultura: ['escultura', 'mármol', 'talla']
};

const ExplorePage: React.FC<ExplorePageProps> = ({ userRole, savedArtIds, onToggleSave }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>([]);
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  const captureGridFlip = useCallback(() => {
    if (!gridRef.current || prefersReducedMotion()) return;
    const cards = gridRef.current.querySelectorAll('[data-flip-explore]');
    if (cards.length === 0) return;
    gsap.killTweensOf(cards);
    flipStateRef.current = Flip.getState(cards);
  }, []);

  const togglePeriod = (period: string) => {
    hapticService.light();
    captureGridFlip();
    setSelectedPeriods((prev) =>
      prev.includes(period) ? prev.filter((p) => p !== period) : [...prev, period]
    );
  };

  const toggleTech = (tech: string) => {
    hapticService.light();
    captureGridFlip();
    setSelectedTechs((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
    );
  };

  const clearAll = () => {
    hapticService.light();
    captureGridFlip();
    setSelectedPeriods([]);
    setSelectedTechs([]);
  };

  const visibleIds = useMemo(() => {
    const filtered = ARTWORKS_DATA.filter((art) => {
      const periodOk = selectedPeriods.length === 0 || selectedPeriods.includes(art.period);
      const techOk =
        selectedTechs.length === 0 ||
        selectedTechs.some((t) => {
          const kws = TECHNIQUE_KEYWORDS[t] || [];
          const hay = `${art.description} ${art.tags.join(' ')} ${art.period}`.toLowerCase();
          return kws.some((kw) => hay.includes(kw));
        });
      return periodOk && techOk;
    });
    return new Set(filtered.map((a) => a.id));
  }, [selectedPeriods, selectedTechs]);

  useLayoutEffect(() => {
    const state = flipStateRef.current;
    flipStateRef.current = null;
    if (!state || !gridRef.current || prefersReducedMotion()) return;

    Flip.from(state, {
      duration: 0.5,
      ease: 'power3.out',
      scale: true,
      absolute: false,
      absoluteOnLeave: true,
      stagger: 0.02,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { opacity: 0, scale: 0.86 },
          { opacity: 1, scale: 1, duration: 0.42, stagger: 0.025, ease: 'back.out(1.25)' }
        ),
      onLeave: (els) =>
        gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.25, ease: 'power2.in' })
    });
  }, [selectedPeriods, selectedTechs]);

  const headerTitle = userRole === 'teacher' ? 'Archivo Digital' : 'Explorar Colección';
  const headerSubtitle =
    userRole === 'teacher'
      ? 'Herramientas de filtrado curricular en vivo'
      : 'Descubre tus obras favoritas por época y soporte';

  return (
    <div className="min-h-screen bg-mnac-bg text-mnac-textPrimary pt-20 pb-24 md:pb-0 flex flex-col">
      {/* Top Bar */}
      <div className="sticky top-20 z-30 bg-mnac-bg/90 backdrop-blur-md border-b border-white/10 px-5 sm:px-6 py-4">
        <div className="max-w-[1920px] mx-auto flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mnac-accent block mb-0.5">
              Colección
            </span>
            <h1 className="font-serif italic text-2xl sm:text-3xl text-white">{headerTitle}</h1>
            <p className="text-xs text-mnac-textSecondary hidden md:block">{headerSubtitle}</p>
          </div>

          <div className="flex items-center gap-3">
            {(selectedPeriods.length > 0 || selectedTechs.length > 0) && (
              <button
                type="button"
                onClick={clearAll}
                className="text-[10px] font-bold uppercase tracking-widest text-mnac-accent hover:underline"
              >
                Limpiar
              </button>
            )}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="md:hidden flex items-center gap-2 border border-white/15 bg-mnac-surface text-white rounded-full px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-mnac-accent hover:border-mnac-accent active:scale-95 transition-all"
            >
              <SlidersHorizontal size={14} /> Filtros
            </button>
            <div className="hidden md:flex items-center gap-2 border-l border-white/10 pl-4 text-xs font-bold uppercase tracking-widest text-mnac-textSecondary tabular-nums">
              <span>{visibleIds.size} Resultados</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-grow flex max-w-[1920px] mx-auto w-full relative">
        {/* Sidebar Filtros */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-40 w-80 bg-mnac-surface border-r border-white/10 transform transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] p-6 overflow-y-auto
            md:relative md:translate-x-0 md:w-64 md:block
            ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:shadow-none'}
          `}
        >
          <div className="flex justify-between items-center mb-8 md:hidden">
            <span className="font-serif italic text-xl text-white">Filtros</span>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 rounded-full bg-white/5 text-white active:scale-95"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-8">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-4 flex justify-between">
                Periodo <ChevronDown size={14} />
              </h3>
              <div className="space-y-2.5">
                {PERIOD_OPTIONS.map((period) => {
                  const checked = selectedPeriods.includes(period);
                  return (
                    <button
                      key={period}
                      type="button"
                      onClick={() => togglePeriod(period)}
                      className="w-full flex items-center gap-3 text-left group"
                    >
                      <div
                        className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-mnac-accent border-mnac-accent text-white'
                            : 'border-white/25 group-hover:border-mnac-accent'
                        }`}
                      >
                        {checked && <Check size={11} strokeWidth={3} />}
                      </div>
                      <span
                        className={`text-sm transition-colors ${
                          checked ? 'text-white font-semibold' : 'text-mnac-textSecondary group-hover:text-white'
                        }`}
                      >
                        {period}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-4 flex justify-between">
                Técnica y Soporte <ChevronDown size={14} />
              </h3>
              <div className="space-y-2.5">
                {Object.keys(TECHNIQUE_KEYWORDS).map((tech) => {
                  const checked = selectedTechs.includes(tech);
                  return (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => toggleTech(tech)}
                      className="w-full flex items-center gap-3 text-left group"
                    >
                      <div
                        className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-mnac-accent border-mnac-accent text-white'
                            : 'border-white/25 group-hover:border-mnac-accent'
                        }`}
                      >
                        {checked && <Check size={11} strokeWidth={3} />}
                      </div>
                      <span
                        className={`text-sm transition-colors ${
                          checked ? 'text-white font-semibold' : 'text-mnac-textSecondary group-hover:text-white'
                        }`}
                      >
                        {tech}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Grid con GSAP Flip */}
        <main className="flex-1 p-5 sm:p-6 md:p-8 bg-mnac-bg">
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 relative"
          >
            {ARTWORKS_DATA.map((art) => {
              const isVisible = visibleIds.has(art.id);
              return (
                <div
                  key={art.id}
                  data-flip-explore
                  data-flip-id={art.id}
                  className={isVisible ? 'block will-change-transform' : 'hidden'}
                >
                  <ArtCard
                    artwork={art}
                    isSaved={savedArtIds.includes(art.id)}
                    onToggleSave={() => onToggleSave(art.id)}
                  />
                </div>
              );
            })}
          </div>
        </main>
      </div>
      <Footer role={userRole} />
    </div>
  );
};

export default ExplorePage;
