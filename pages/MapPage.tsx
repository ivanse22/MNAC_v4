import React, { useState, useMemo, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { UserRole } from '../types';
import {
  ZoomIn,
  ZoomOut,
  MapPin,
  X,
  Layers,
  Navigation,
  Search,
  LocateFixed,
  ArrowRight,
  Clock,
  Sparkles,
  Accessibility,
  Coffee,
  Compass,
  DoorOpen,
  Info,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import OptimizedImage from '../components/OptimizedImage';
import { Link, useSearchParams } from 'react-router-dom';
import HairlineMuseumMap, { PointCategory } from "../components/HairlineMuseumMap";
import { hapticService } from '../services/hapticService';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS, MUSEUM_POINTS, LEVEL_INFO } from "../data/museumMap";
import { getMuseumPointIdForArtwork } from '../services/curatorialAiService';
import { gsap, Flip, prefersReducedMotion, pressSquash, releaseRebound } from '../lib/gsapMotion';

interface MapPageProps {
  userRole: UserRole;
}

const CATEGORY_FILTERS: { id: 'all' | PointCategory; label: string }[] = [
  { id: 'all', label: 'Todo' },
  { id: 'art', label: 'Salas de Arte' },
  { id: 'service', label: 'Servicios' },
  { id: 'accessibility', label: 'Accesibilidad' }
];

const MapPage: React.FC<MapPageProps> = () => {
  const [searchParams] = useSearchParams();
  const artworkParam = searchParams.get('artwork');
  const focusedArtwork = useMemo(
    () => (artworkParam ? ARTWORKS_DATA.find((a) => a.id === artworkParam) : undefined),
    [artworkParam]
  );

  const [activeLevel, setActiveLevel] = useState<0 | 1>(() => {
    if (artworkParam && ARTWORK_LOCATIONS[artworkParam]) {
      return ARTWORK_LOCATIONS[artworkParam].level;
    }
    return 0;
  });
  const [explodedView, setExplodedView] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | PointCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(() =>
    artworkParam ? getMuseumPointIdForArtwork(artworkParam) : 'p0-romanesque'
  );
  const [showRoute, setShowRoute] = useState(Boolean(artworkParam));
  const [showStructureGuide, setShowStructureGuide] = useState(false);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Estado de Isla Dinámica con GSAP Flip + Squash & Stretch
  const [isCardCompact, setIsCardCompact] = useState(false);
  const cardShellRef = useRef<HTMLDivElement | null>(null);
  const cardInnerRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const wasOpenRef = useRef<boolean>(Boolean(selectedRoomId));
  const lastRoomRef = useRef<(typeof MUSEUM_POINTS)[number] | null>(null);
  const cardDragRef = useRef<{
    active: boolean;
    startY: number;
    startTime: number;
    currentDy: number;
  }>({ active: false, startY: 0, startTime: 0, currentDy: 0 });

  const captureShellFlip = useCallback(() => {
    if (!cardShellRef.current || prefersReducedMotion()) return;
    gsap.killTweensOf([cardShellRef.current, cardInnerRef.current]);
    flipStateRef.current = Flip.getState(cardShellRef.current, {
      props: 'borderRadius,backgroundColor,boxShadow'
    });
  }, []);

  const setCompactWithFlip = useCallback(
    (nextCompact: boolean) => {
      setIsCardCompact((prev) => {
        if (prev === nextCompact) return prev;
        captureShellFlip();
        return nextCompact;
      });
    },
    [captureShellFlip]
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (artworkParam) {
      const loc = ARTWORK_LOCATIONS[artworkParam];
      if (loc) setActiveLevel(loc.level);
      setSelectedRoomId(getMuseumPointIdForArtwork(artworkParam));
      setCategoryFilter('all');
      setShowRoute(true);
      setIsCardCompact(false);
    }
  }, [artworkParam]);

  const filteredPoints = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return MUSEUM_POINTS.filter((pt) => {
      const matchesCat = categoryFilter === 'all' || pt.category === categoryFilter;
      const matchesSearch =
        !q ||
        pt.title.toLowerCase().includes(q) ||
        pt.subtitle.toLowerCase().includes(q) ||
        pt.roomCode.toLowerCase().includes(q) ||
        pt.wing.toLowerCase().includes(q) ||
        pt.desc.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [categoryFilter, searchQuery]);

  const currentFloorPoints = useMemo(
    () => filteredPoints.filter((pt) => pt.level === activeLevel),
    [filteredPoints, activeLevel]
  );

  const selectedRoom = MUSEUM_POINTS.find((p) => p.id === selectedRoomId) || null;
  if (selectedRoom) {
    lastRoomRef.current = selectedRoom;
  }
  const activeRoomData = selectedRoom || lastRoomRef.current;

  // Auto-colapso inmediato a Isla de 1 línea con GSAP Flip cuando el visitante interactúa con el mapa
  const handleMapInteract = useCallback(() => {
    if (selectedRoomId && !isCardCompact) {
      setCompactWithFlip(true);
    }
  }, [selectedRoomId, isCardCompact, setCompactWithFlip]);

  const dismissRoomModule = useCallback(() => {
    if (!cardShellRef.current || prefersReducedMotion()) {
      setSelectedRoomId(null);
      setShowRoute(false);
      setIsCardCompact(false);
      return;
    }
    gsap.to(cardShellRef.current, {
      y: 110,
      scale: 0.92,
      opacity: 0,
      duration: 0.28,
      ease: 'power3.in',
      onComplete: () => {
        setSelectedRoomId(null);
        setShowRoute(false);
        setIsCardCompact(false);
        if (cardShellRef.current) {
          gsap.set(cardShellRef.current, { clearProps: 'y,scale,opacity' });
        }
      }
    });
  }, []);

  const handleSelectPoint = (id: string) => {
    hapticService.light();
    if (id === selectedRoomId && isCardCompact) {
      setCompactWithFlip(false);
      return;
    }
    if (selectedRoomId) {
      captureShellFlip();
    }
    const target = MUSEUM_POINTS.find((p) => p.id === id);
    if (target && target.level !== activeLevel) {
      setActiveLevel(target.level);
    }
    setSelectedRoomId(id);
    setShowRoute(false);
    setIsCardCompact(false);
  };

  // Coreografía GSAP Flip + Squash & Stretch + Stagger en cada transición de la Isla
  useLayoutEffect(() => {
    const shell = cardShellRef.current;
    const inner = cardInnerRef.current;
    if (!shell || !inner || prefersReducedMotion()) {
      wasOpenRef.current = Boolean(selectedRoomId);
      flipStateRef.current = null;
      return;
    }

    const q = gsap.utils.selector(inner);

    // Caso A: Entrada inicial desde oculto
    if (selectedRoomId && !wasOpenRef.current) {
      wasOpenRef.current = true;
      flipStateRef.current = null;
      gsap.fromTo(
        shell,
        { y: 95, scale: 0.9, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.56, ease: 'back.out(1.25)', overwrite: 'auto' }
      );
      gsap.fromTo(
        q('[data-card-stagger]'),
        { y: 12, opacity: 0, filter: 'blur(4px)' },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.38,
          stagger: 0.045,
          delay: 0.08,
          ease: 'power3.out'
        }
      );
      return;
    }

    wasOpenRef.current = Boolean(selectedRoomId);
    if (!selectedRoomId) {
      flipStateRef.current = null;
      return;
    }

    // Caso B: Morphing físico entre Ficha Expandida <-> Isla Dinámica (o cambio de sala/ruta)
    if (flipStateRef.current) {
      const state = flipStateRef.current;
      flipStateRef.current = null;

      Flip.from(state, {
        duration: isCardCompact ? 0.48 : 0.56,
        ease: isCardCompact ? 'mnacIslandOut' : 'mnacFluidSpring',
        scale: false,
        absolute: false
      });

      if (isCardCompact) {
        // Rebote líquido de cápsula al encoger + aparición elástica de sus 3 piezas
        gsap.fromTo(
          inner,
          { scaleX: 1.045, scaleY: 0.91 },
          { scaleX: 1, scaleY: 1, duration: 0.58, delay: 0.1, ease: 'elastic.out(1.2, 0.44)' }
        );
        gsap.fromTo(
          q('[data-island-part]'),
          { opacity: 0, y: 5, scale: 0.92, filter: 'blur(3px)' },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
            duration: 0.32,
            stagger: 0.035,
            delay: 0.06,
            ease: 'back.out(1.5)'
          }
        );
      } else {
        // Expansión orgánica hacia arriba + cascada curatorial
        gsap.fromTo(
          inner,
          { scaleX: 0.965, scaleY: 1.025 },
          { scaleX: 1, scaleY: 1, duration: 0.52, ease: 'elastic.out(1.05, 0.5)' }
        );
        gsap.fromTo(
          q('[data-card-stagger]'),
          { opacity: 0, y: 12, filter: 'blur(4px)' },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 0.38,
            stagger: 0.04,
            delay: 0.05,
            ease: 'power3.out'
          }
        );
      }
    }
  }, [isCardCompact, selectedRoomId, showRoute]);

  const handleResetView = () => {
    hapticService.light();
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    const q = val.toLowerCase().trim();
    if (q.length >= 2) {
      const firstMatch = MUSEUM_POINTS.find(
        (pt) =>
          pt.title.toLowerCase().includes(q) ||
          pt.subtitle.toLowerCase().includes(q) ||
          pt.desc.toLowerCase().includes(q)
      );
      if (firstMatch) {
        setActiveLevel(firstMatch.level);
        setSelectedRoomId(firstMatch.id);
      }
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-mnac-bg relative overflow-hidden flex flex-col font-sans text-mnac-textPrimary">
      {/* --- HAIRLINE ISOMETRIC CANVAS --- */}
      <div className="absolute inset-0 pt-28 pb-36">
        <HairlineMuseumMap
          points={filteredPoints}
          activeLevel={activeLevel}
          explodedView={explodedView}
          selectedId={selectedRoomId}
          onSelectPoint={handleSelectPoint}
          scale={scale}
          onScaleChange={setScale}
          pan={pan}
          onPanChange={setPan}
          showRoute={showRoute}
          onMapInteract={handleMapInteract}
        />
      </div>

      {/* --- TOP HUD: TITLE, COMPASS/NORTH, STRUCTURE INFO, SEARCH & PILLS --- */}
      <div className="relative z-20 pt-24 md:pt-28 px-4 sm:px-6 pointer-events-none">
        <div className="max-w-5xl mx-auto space-y-3 pointer-events-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-mnac-accent" />
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-mnac-textSecondary">
                  {LEVEL_INFO[activeLevel].title}
                </span>
              </div>
              <h1 className="font-serif italic text-3xl sm:text-4xl text-white leading-none tracking-tight">
                Mapa del Museo
              </h1>
              {focusedArtwork && (
                <Link
                  to={`/artwork/${focusedArtwork.id}`}
                  className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-mnac-accent/15 border border-mnac-accent/35 text-[11px] font-semibold text-white hover:bg-mnac-accent/25 transition-colors"
                >
                  <MapPin size={12} className="text-mnac-accent" />
                  <span>
                    Ubicando: {focusedArtwork.title} ({ARTWORK_LOCATIONS[focusedArtwork.id]?.roomCode || focusedArtwork.period})
                  </span>
                </Link>
              )}
            </div>

            {/* Compass & Structure Guide Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full bg-mnac-surface/90 backdrop-blur-md border border-white/10 text-[11px] font-semibold text-mnac-secondary">
                <Compass size={14} className="text-mnac-accent" />
                <span>N ↑ Plaça d’Espanya</span>
              </div>
              <button
                onClick={() => {
                  hapticService.light();
                  setShowStructureGuide(!showStructureGuide);
                }}
                aria-label="Estructura y salidas del museo"
                className={`h-11 px-3.5 rounded-full border backdrop-blur-md flex items-center gap-2 text-xs font-bold active:scale-95 transition-all ${
                  showStructureGuide
                    ? 'bg-mnac-accent text-white border-mnac-accent'
                    : 'bg-mnac-surface/90 text-white border-white/15'
                }`}
              >
                <Info size={16} />
                <span className="hidden sm:inline">Estructura</span>
              </button>
            </div>
          </div>

          {/* Expandable Museum Orientation & Exits Legend */}
          {showStructureGuide && (
            <div className="p-4 rounded-2xl bg-mnac-surface/95 backdrop-blur-xl border border-white/15 shadow-2xl space-y-2.5 text-xs animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-mnac-accent">
                  Cómo orientarte en el Palau Nacional
                </span>
                <button
                  onClick={() => setShowStructureGuide(false)}
                  className="text-mnac-textSecondary hover:text-white p-1"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-xl bg-mnac-bg/80 border border-white/5 flex items-start gap-2">
                  <Compass size={14} className="text-mnac-accent shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Norte (Fachada)</p>
                    <p className="text-mnac-textSecondary">Mirando a Plaça d’Espanya y Montjuïc</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-mnac-bg/80 border border-white/5 flex items-start gap-2">
                  <DoorOpen size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Entradas y Salidas</p>
                    <p className="text-mnac-textSecondary">P0 Centro Norte · Vestíbulo Principal</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-mnac-bg/80 border border-white/5 flex items-start gap-2">
                  <Layers size={14} className="text-mnac-secondary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Alas del Palacio</p>
                    <p className="text-mnac-textSecondary">Oeste: Románico/Gótico · Este: Renac./Barroco</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-mnac-accent pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Buscar sala, salida, baños, taquilla, ascensor..."
              className="w-full h-11 bg-mnac-surface/90 backdrop-blur-xl border border-white/10 rounded-full pl-11 pr-10 text-xs sm:text-sm text-white placeholder-mnac-textSecondary/60 focus:outline-none focus:border-mnac-accent shadow-lg"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-mnac-textSecondary hover:text-white p-1"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  hapticService.light();
                  setCategoryFilter(cat.id);
                }}
                className={`shrink-0 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider border active:scale-95 transition-all ${
                  categoryFilter === cat.id
                    ? 'bg-mnac-accent text-white border-mnac-accent'
                    : 'bg-mnac-surface/85 backdrop-blur-md text-mnac-textSecondary border-white/10 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Quick-Jump Chips for Current Floor */}
          {currentFloorPoints.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {currentFloorPoints.map((pt) => {
                const active = selectedRoomId === pt.id;
                return (
                  <button
                    key={pt.id}
                    onClick={() => handleSelectPoint(pt.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-[11px] font-medium border active:scale-95 transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-black/50 backdrop-blur-md text-mnac-textPrimary border-white/15'
                    }`}
                  >
                    {pt.category === 'accessibility' && <Accessibility size={13} className={active ? 'text-black' : 'text-emerald-400'} />}
                    {pt.category === 'service' && <Coffee size={13} className={active ? 'text-black' : 'text-mnac-secondary'} />}
                    {pt.category === 'art' && <Sparkles size={13} className={active ? 'text-black' : 'text-mnac-accent'} />}
                    <span>{pt.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* --- MOBILE RIGHT VERTICAL RAIL (ZOOM, 3D, RECENTER) --- */}
      {!selectedRoom && (
        <div className="fixed right-3 bottom-36 z-20 flex md:hidden flex-col items-center gap-1 bg-mnac-surface/95 backdrop-blur-xl shadow-2xl rounded-full p-1.5 border border-white/15">
          <button
            onClick={() => {
              hapticService.light();
              setExplodedView(!explodedView);
              handleMapInteract();
            }}
            aria-label="Vista 3D por plantas"
            className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all ${
              explodedView ? 'bg-mnac-accent/25 text-mnac-accent' : 'text-mnac-textSecondary hover:text-white'
            }`}
          >
            <Layers size={18} />
          </button>
          <button
            onClick={() => {
              hapticService.light();
              setScale((prev) => Math.min(3, Number((prev + 0.3).toFixed(2))));
            }}
            aria-label="Acercar"
            className="w-10 h-10 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
          >
            <ZoomIn size={18} />
          </button>
          <button
            onClick={() => {
              hapticService.light();
              setScale((prev) => Math.max(0.75, Number((prev - 0.3).toFixed(2))));
            }}
            aria-label="Alejar"
            className="w-10 h-10 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
          >
            <ZoomOut size={18} />
          </button>
          <button
            onClick={handleResetView}
            aria-label="Centrar mapa"
            className="w-10 h-10 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
          >
            <LocateFixed size={18} />
          </button>
        </div>
      )}

      {/* --- FLOOR SWITCHER (MOBILE: COMPACT PILL CLEAR OF DOCK; DESKTOP: FULL CONTROLS) --- */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 z-20 items-center gap-2 bg-mnac-surface/95 backdrop-blur-xl shadow-2xl rounded-full p-1.5 border border-white/15 bottom-36 md:bottom-8 transition-all ${
          selectedRoom ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* 2-Level MNAC Switcher with Sliding Pill */}
        <div className="relative grid grid-cols-2 bg-mnac-bg rounded-full p-1 gap-1">
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-mnac-accent shadow transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-events-none"
            style={{
              transform: activeLevel === 0 ? 'translateX(0%)' : 'translateX(100%)'
            }}
          />
          {([0, 1] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => {
                hapticService.light();
                setActiveLevel(lvl);
              }}
              className={`relative z-10 min-h-[40px] px-4 rounded-full text-xs font-bold transition-colors duration-150 active:scale-95 whitespace-nowrap ${
                activeLevel === lvl
                  ? 'text-white'
                  : 'text-mnac-textSecondary hover:text-white'
              }`}
            >
              {LEVEL_INFO[lvl].short}
            </button>
          ))}
        </div>

        {/* Desktop-only inline Zoom/3D/Center controls */}
        <div className="hidden md:flex items-center gap-1.5">
          <div className="w-px h-6 bg-white/15 mx-1" />
          <button
            onClick={() => {
              hapticService.light();
              setExplodedView(!explodedView);
              handleMapInteract();
            }}
            aria-label="Vista 3D por plantas"
            title="Separar plantas en 3D"
            className={`w-11 h-11 rounded-full flex items-center justify-center active:scale-90 transition-all ${
              explodedView ? 'bg-mnac-accent/25 text-mnac-accent' : 'text-mnac-textSecondary hover:text-white'
            }`}
          >
            <Layers size={19} />
          </button>
          <button
            onClick={() => {
              hapticService.light();
              setScale((prev) => Math.max(0.75, Number((prev - 0.3).toFixed(2))));
              handleMapInteract();
            }}
            aria-label="Alejar"
            className="w-11 h-11 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
          >
            <ZoomOut size={19} />
          </button>
          <button
            onClick={() => {
              hapticService.light();
              setScale((prev) => Math.min(3, Number((prev + 0.3).toFixed(2))));
              handleMapInteract();
            }}
            aria-label="Acercar"
            className="w-11 h-11 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
          >
            <ZoomIn size={19} />
          </button>
          <button
            onClick={handleResetView}
            aria-label="Centrar mapa"
            className="w-11 h-11 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
          >
            <LocateFixed size={19} />
          </button>
        </div>
      </div>

      {/* --- GSAP FLIP DYNAMIC ISLAND ROOM MODULE (48px OBSIDIAN PILL <-> FULL EDITORIAL CARD) --- */}
      <div
        ref={cardShellRef}
        onTouchStart={(e) => {
          if ((e.target as HTMLElement).closest('[data-no-drag="true"], a')) return;
          gsap.killTweensOf([cardShellRef.current, cardInnerRef.current]);
          cardDragRef.current = {
            active: true,
            startY: e.touches[0].clientY,
            startTime: performance.now(),
            currentDy: 0
          };
        }}
        onTouchMove={(e) => {
          if (!cardDragRef.current.active || !selectedRoom) return;
          const rawDy = e.touches[0].clientY - cardDragRef.current.startY;
          const dy = isCardCompact
            ? rawDy < 0
              ? rawDy * 0.48
              : rawDy
            : rawDy < 0
            ? rawDy * 0.18
            : rawDy;
          cardDragRef.current.currentDy = rawDy;

          // Seguimiento directo 1:1 + deformación elástica sutil proporcional al tirón
          const stretchMag = Math.min(0.055, Math.abs(dy) / 1100);
          if (cardShellRef.current) {
            gsap.set(cardShellRef.current, { y: dy });
          }
          if (cardInnerRef.current) {
            gsap.set(cardInnerRef.current, {
              scaleX: dy < 0 ? 1 - stretchMag * 0.7 : 1 + stretchMag * 0.5,
              scaleY: dy < 0 ? 1 + stretchMag : 1 - stretchMag * 0.45
            });
          }
        }}
        onTouchEnd={() => {
          if (!cardDragRef.current.active) return;
          cardDragRef.current.active = false;

          const rawDy = cardDragRef.current.currentDy;
          const elapsed = Math.max(1, performance.now() - cardDragRef.current.startTime);
          const velocity = rawDy / elapsed; // px/ms

          const snapBack = () => {
            if (cardShellRef.current) {
              gsap.to(cardShellRef.current, {
                y: 0,
                duration: 0.58,
                ease: 'elastic.out(1.15, 0.45)'
              });
            }
            if (cardInnerRef.current) {
              gsap.to(cardInnerRef.current, {
                scaleX: 1,
                scaleY: 1,
                duration: 0.58,
                ease: 'elastic.out(1.15, 0.45)'
              });
            }
          };

          if (!isCardCompact) {
            if (rawDy > 165 || velocity > 0.95) {
              hapticService.light();
              if (cardInnerRef.current) gsap.set(cardInnerRef.current, { scaleX: 1, scaleY: 1 });
              dismissRoomModule();
            } else if (rawDy > 38 || velocity > 0.35) {
              hapticService.light();
              if (cardShellRef.current) gsap.set(cardShellRef.current, { y: 0 });
              if (cardInnerRef.current) gsap.set(cardInnerRef.current, { scaleX: 1, scaleY: 1 });
              setCompactWithFlip(true);
            } else {
              snapBack();
            }
          } else {
            if (rawDy < -24 || velocity < -0.26) {
              hapticService.light();
              if (cardShellRef.current) gsap.set(cardShellRef.current, { y: 0 });
              if (cardInnerRef.current) gsap.set(cardInnerRef.current, { scaleX: 1, scaleY: 1 });
              setCompactWithFlip(false);
            } else if (rawDy > 46 || velocity > 0.38) {
              hapticService.light();
              if (cardInnerRef.current) gsap.set(cardInnerRef.current, { scaleX: 1, scaleY: 1 });
              dismissRoomModule();
            } else {
              snapBack();
            }
          }
        }}
        style={{
          touchAction: 'none',
          borderRadius: isCardCompact ? '999px' : '24px'
        }}
        className={`fixed z-30 backdrop-blur-2xl overflow-hidden will-change-transform origin-bottom left-3 right-3 mx-auto bottom-36 md:left-8 md:right-auto md:mx-0 md:bottom-8 ${
          isCardCompact
            ? 'w-[min(92vw,346px)] bg-[#0f0f0f]/95 border border-white/18 shadow-[0_16px_40px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.16)]'
            : 'w-[min(94vw,420px)] bg-mnac-surface/95 border border-white/14 shadow-[0_24px_60px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.1)]'
        } ${selectedRoom ? 'pointer-events-auto' : 'opacity-0 translate-y-32 pointer-events-none'}`}
      >
        <div ref={cardInnerRef} className="w-full origin-center will-change-transform">
          {activeRoomData && isCardCompact && (
            /* VISTA COMPACTA: VERDADERA CÁPSULA DYNAMIC ISLAND DE 1 LÍNEA (50px) */
            <div className="h-[50px] pl-2 pr-2 flex items-center justify-between gap-2 whitespace-nowrap select-none">
              <button
                type="button"
                data-no-drag="true"
                onPointerDown={(e) => pressSquash(e.currentTarget)}
                onPointerUp={(e) => releaseRebound(e.currentTarget)}
                onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                onClick={() => {
                  hapticService.light();
                  setCompactWithFlip(false);
                }}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-left py-1"
              >
                {/* Miniatura circular con pulso vivo */}
                <div
                  data-island-part
                  className="relative w-8 h-8 rounded-full overflow-hidden bg-mnac-bg border border-white/20 shrink-0 flex items-center justify-center shadow-inner"
                >
                  {activeRoomData.image ? (
                    <img
                      src={activeRoomData.image}
                      alt={activeRoomData.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <MapPin size={14} className="text-mnac-accent" />
                  )}
                  {showRoute && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-mnac-accent ring-2 ring-[#0f0f0f]" />
                  )}
                </div>

                {/* Línea única inteligente */}
                <div
                  data-island-part
                  className="min-w-0 flex-1 flex items-center gap-1.5 overflow-hidden"
                >
                  {showRoute ? (
                    <>
                      <Navigation size={12} className="text-mnac-accent shrink-0" />
                      <span className="text-xs font-semibold text-white truncate">
                        {activeRoomData.directions[0]}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-mnac-accent shrink-0 tabular-nums">
                        · {activeRoomData.walkTime}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-serif italic text-sm text-white truncate">
                        {activeRoomData.title}
                      </span>
                      <span className="text-white/25 shrink-0">·</span>
                      <span className="text-[10px] font-mono font-bold uppercase text-mnac-accent shrink-0 tabular-nums">
                        {activeRoomData.roomCode}
                      </span>
                    </>
                  )}
                </div>
              </button>

              {/* Controles derechos de cápsula */}
              <div data-island-part data-no-drag="true" className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.medium();
                    setShowRoute(!showRoute);
                  }}
                  title={showRoute ? 'Ocultar ruta' : 'Mostrar ruta en el mapa'}
                  className={`h-7 px-2.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border transition-colors ${
                    showRoute
                      ? 'bg-mnac-accent text-white border-mnac-accent shadow-[0_0_12px_rgba(241,74,50,0.45)]'
                      : 'bg-white/[0.08] text-mnac-secondary border-white/12 hover:text-white'
                  }`}
                >
                  <Navigation size={10} />
                  <span>Ruta</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    setCompactWithFlip(false);
                  }}
                  aria-label="Expandir isla"
                  className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/15 flex items-center justify-center text-white/80 hover:text-white transition-colors"
                >
                  <ChevronUp size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    dismissRoomModule();
                  }}
                  aria-label="Cerrar sala"
                  className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-mnac-textSecondary hover:text-white transition-colors"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

          {activeRoomData && !isCardCompact && (
            /* VISTA EXPANDIDA: FICHA EDITORIAL COREOGRAFIADA CON GSAP STAGGER */
            <div className="relative p-4 sm:p-5 pt-2.5 space-y-4">
              {/* Asa táctil superior (tocar reduce a Dynamic Island) */}
              <button
                type="button"
                data-no-drag="true"
                onClick={() => {
                  hapticService.light();
                  setCompactWithFlip(true);
                }}
                aria-label="Reducir a Isla Dinámica"
                title="Reducir a 1 línea"
                className="w-full py-1 flex justify-center group"
              >
                <span className="w-10 h-1 rounded-full bg-white/25 group-hover:bg-white/50 group-hover:w-12 transition-all duration-200" />
              </button>

              {/* Controles superiores derechos: Minimizar a Isla + Cerrar */}
              <div
                data-no-drag="true"
                className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-10"
              >
                <button
                  type="button"
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.light();
                    setCompactWithFlip(true);
                  }}
                  aria-label="Reducir ventana a una línea"
                  title="Reducir a Isla Dinámica"
                  className="w-8 h-8 bg-white/10 hover:bg-white/18 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white transition-colors"
                >
                  <ChevronDown size={16} />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.light();
                    dismissRoomModule();
                  }}
                  aria-label="Cerrar detalle"
                  className="w-8 h-8 bg-white/10 hover:bg-white/18 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div data-card-stagger className="flex gap-3.5 pr-16">
                {activeRoomData.image ? (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-mnac-bg border border-white/12 shrink-0 shadow-md">
                    <OptimizedImage
                      src={activeRoomData.image}
                      alt={activeRoomData.title}
                      aspectRatio="aspect-square"
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-mnac-bg border border-white/12 flex items-center justify-center text-mnac-accent shrink-0">
                    <MapPin size={22} />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-mnac-accent text-[10px] font-bold uppercase tracking-widest tabular-nums">
                      {activeRoomData.roomCode}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className="text-[10px] text-mnac-secondary font-medium">
                      {activeRoomData.wing}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className="text-[10px] text-mnac-textSecondary flex items-center gap-1 tabular-nums">
                      <Clock size={10} /> {activeRoomData.walkTime}
                    </span>
                  </div>
                  <h2 className="font-serif italic text-xl sm:text-2xl text-white leading-tight truncate">
                    {activeRoomData.title}
                  </h2>
                  <p className="text-mnac-textSecondary text-xs font-light line-clamp-2 mt-1">
                    {activeRoomData.desc}
                  </p>
                </div>
              </div>

              {/* Step-by-step Wayfinding Directions */}
              {showRoute && (
                <div
                  data-card-stagger
                  className="p-3.5 rounded-2xl bg-mnac-bg/90 border border-mnac-accent/40 space-y-1.5"
                >
                  <span className="text-[10px] font-bold uppercase tracking-widest text-mnac-accent block tabular-nums">
                    Cómo llegar · {activeRoomData.walkTime}
                  </span>
                  {activeRoomData.directions.map((step, i) => (
                    <p key={i} className="text-xs text-mnac-textPrimary flex items-start gap-2">
                      <span className="font-mono text-[10px] text-mnac-accent font-bold mt-0.5 tabular-nums">
                        0{i + 1}
                      </span>
                      <span>{step}</span>
                    </p>
                  ))}
                </div>
              )}

              {/* Action Buttons with Tactile Squash & Rebound */}
              <div data-card-stagger className="flex gap-2.5" data-no-drag="true">
                <button
                  type="button"
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.medium();
                    const enabling = !showRoute;
                    captureShellFlip();
                    setShowRoute(enabling);
                    if (enabling) {
                      setIsCardCompact(true);
                    }
                  }}
                  className={`flex-1 min-h-[44px] py-3 px-4 rounded-full text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors border ${
                    showRoute
                      ? 'bg-white text-black border-white'
                      : 'bg-mnac-accent text-white border-mnac-accent shadow-lg'
                  }`}
                >
                  <Navigation size={15} /> {showRoute ? 'Ocultar Ruta' : 'Cómo Llegar'}
                </button>

                {activeRoomData.artworkId ? (
                  <Link
                    to={`/artwork/${activeRoomData.artworkId}`}
                    onPointerDown={(e) => pressSquash(e.currentTarget)}
                    onPointerUp={(e) => releaseRebound(e.currentTarget)}
                    onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                    onClick={() => hapticService.light()}
                    className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-mnac-bg border border-white/15 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 hover:border-white/30 transition-colors"
                  >
                    Ver Obra <ArrowRight size={15} />
                  </Link>
                ) : activeRoomData.tourFilter ? (
                  <Link
                    to={`/tours?filter=${activeRoomData.tourFilter}`}
                    onPointerDown={(e) => pressSquash(e.currentTarget)}
                    onPointerUp={(e) => releaseRebound(e.currentTarget)}
                    onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                    onClick={() => hapticService.light()}
                    className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-mnac-bg border border-white/15 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 hover:border-white/30 transition-colors"
                  >
                    Itinerarios <ArrowRight size={15} />
                  </Link>
                ) : (
                  <Link
                    to="/visit"
                    onPointerDown={(e) => pressSquash(e.currentTarget)}
                    onPointerUp={(e) => releaseRebound(e.currentTarget)}
                    onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                    onClick={() => hapticService.light()}
                    className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-mnac-bg border border-white/15 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 hover:border-white/30 transition-colors"
                  >
                    Info Visita <ArrowRight size={15} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MapPage;
