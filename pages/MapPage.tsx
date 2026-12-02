import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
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

  // Estado de Isla Dinámica (compact = módulo de 1 línea de 52px; false = ficha expandida)
  const [isCardCompact, setIsCardCompact] = useState(false);
  const cardShellRef = useRef<HTMLDivElement | null>(null);
  const lastRoomRef = useRef<(typeof MUSEUM_POINTS)[number] | null>(null);
  const cardDragRef = useRef<{
    active: boolean;
    startY: number;
    startTime: number;
    currentDy: number;
  }>({ active: false, startY: 0, startTime: 0, currentDy: 0 });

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

  // Auto-colapso inmediato a Isla de 1 línea cuando el visitante interactúa con el mapa
  const handleMapInteract = useCallback(() => {
    setIsCardCompact((prev) => {
      if (!prev && selectedRoomId) {
        return true;
      }
      return prev;
    });
  }, [selectedRoomId]);

  const handleSelectPoint = (id: string) => {
    hapticService.light();
    if (id === selectedRoomId && isCardCompact) {
      setIsCardCompact(false);
      return;
    }
    const target = MUSEUM_POINTS.find((p) => p.id === id);
    if (target && target.level !== activeLevel) {
      setActiveLevel(target.level);
    }
    setSelectedRoomId(id);
    setShowRoute(false);
    setIsCardCompact(false);
  };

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

      {/* --- TWO-DETENT DYNAMIC ISLAND ROOM MODULE (52px COMPACT PILL <-> FULL CARD) --- */}
      <div
        ref={cardShellRef}
        onTouchStart={(e) => {
          if ((e.target as HTMLElement).closest('[data-no-drag="true"], a')) return;
          cardDragRef.current = {
            active: true,
            startY: e.touches[0].clientY,
            startTime: performance.now(),
            currentDy: 0
          };
          if (cardShellRef.current) {
            cardShellRef.current.style.transition = 'none';
          }
        }}
        onTouchMove={(e) => {
          if (!cardDragRef.current.active || !selectedRoom) return;
          const rawDy = e.touches[0].clientY - cardDragRef.current.startY;
          // En modo expandido resistir hacia arriba (0.16x); en modo isla permitir estirar hacia arriba suavemente (0.45x)
          const dy = isCardCompact
            ? rawDy < 0
              ? rawDy * 0.45
              : rawDy
            : rawDy < 0
            ? rawDy * 0.16
            : rawDy;
          cardDragRef.current.currentDy = rawDy;

          if (cardShellRef.current) {
            cardShellRef.current.style.transform = `translate3d(0, ${dy}px, 0)`;
          }
        }}
        onTouchEnd={() => {
          if (!cardDragRef.current.active) return;
          cardDragRef.current.active = false;

          const rawDy = cardDragRef.current.currentDy;
          const elapsed = Math.max(1, performance.now() - cardDragRef.current.startTime);
          const velocity = rawDy / elapsed; // px/ms

          if (cardShellRef.current) {
            cardShellRef.current.style.transition = '';
            cardShellRef.current.style.transform = '';
          }

          if (!isCardCompact) {
            // Desde Expandida: tirón muy largo/rápido cierra; deslizamiento normal reduce a Isla de 1 línea
            if (rawDy > 165 || velocity > 0.95) {
              hapticService.light();
              setSelectedRoomId(null);
              setShowRoute(false);
              setIsCardCompact(false);
            } else if (rawDy > 38 || velocity > 0.35) {
              hapticService.light();
              setIsCardCompact(true);
            }
          } else {
            // Desde Isla de 1 línea: deslizar arriba expande; deslizar abajo cierra
            if (rawDy < -26 || velocity < -0.28) {
              hapticService.light();
              setIsCardCompact(false);
            } else if (rawDy > 48 || velocity > 0.38) {
              hapticService.light();
              setSelectedRoomId(null);
              setShowRoute(false);
              setIsCardCompact(false);
            }
          }
        }}
        style={{
          touchAction: 'none',
          borderRadius: isCardCompact ? '28px' : '20px'
        }}
        className={`mnac-island-shell fixed z-30 bg-mnac-surface/95 backdrop-blur-2xl border border-white/14 overflow-hidden will-change-transform origin-bottom left-3 right-3 mx-auto bottom-36 md:left-8 md:right-auto md:mx-0 md:bottom-8 ${
          isCardCompact
            ? 'max-w-[380px] md:w-[380px] min-h-[52px] shadow-[0_14px_34px_rgba(0,0,0,0.65)]'
            : 'max-w-[440px] md:w-[415px] shadow-[0_22px_55px_rgba(0,0,0,0.6)]'
        } ${
          selectedRoom
            ? 'translate-y-0 scale-100 opacity-100 pointer-events-auto'
            : 'translate-y-[calc(100%+140px)] scale-95 opacity-0 pointer-events-none'
        }`}
      >
        {activeRoomData && (
          <>
            {/* CAPA 1: ISLA DINÁMICA DE 1 SOLA LÍNEA (52px de alto) */}
            <div
              aria-hidden={!isCardCompact}
              data-hidden={!isCardCompact ? 'true' : 'false'}
              className={`mnac-island-compact h-[52px] px-2.5 flex items-center justify-between gap-2.5 whitespace-nowrap select-none ${
                isCardCompact
                  ? 'relative opacity-100 scale-100 blur-0 pointer-events-auto'
                  : 'absolute inset-x-0 top-0 opacity-0 scale-[0.96] blur-[3px] pointer-events-none'
              }`}
            >
              {/* Cuerpo clicable de la Isla (tocar expande la ficha completa) */}
              <button
                type="button"
                data-no-drag="true"
                onClick={() => {
                  hapticService.light();
                  setIsCardCompact(false);
                }}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-left active:scale-[0.99] transition-transform"
              >
                {/* Ancla visual izquierda: Miniatura circular 32x32 + indicador de ruta activa */}
                <div className="relative w-8 h-8 rounded-full overflow-hidden bg-mnac-bg border border-white/15 shrink-0 flex items-center justify-center">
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
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-mnac-accent ring-2 ring-mnac-surface" />
                  )}
                </div>

                {/* Texto dinámico de 1 sola línea */}
                <div className="min-w-0 flex-1 flex items-center gap-1.5 overflow-hidden">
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
                      <span className="hidden sm:inline text-[10px] font-mono text-mnac-textSecondary shrink-0 tabular-nums">
                        · {activeRoomData.walkTime}
                      </span>
                    </>
                  )}
                </div>
              </button>

              {/* Acciones derechas en 1 línea: Toggle Ruta + Expandir + Cerrar */}
              <div className="flex items-center gap-1 shrink-0" data-no-drag="true">
                <button
                  type="button"
                  onClick={() => {
                    hapticService.medium();
                    setShowRoute(!showRoute);
                  }}
                  title={showRoute ? 'Ocultar ruta' : 'Mostrar ruta en el mapa'}
                  className={`h-7 px-2.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border active:scale-95 transition-all ${
                    showRoute
                      ? 'bg-mnac-accent text-white border-mnac-accent'
                      : 'bg-white/[0.06] text-mnac-secondary border-white/10 hover:text-white'
                  }`}
                >
                  <Navigation size={11} />
                  <span>Ruta</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    setIsCardCompact(false);
                  }}
                  aria-label="Expandir información de sala"
                  title="Expandir"
                  className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/12 flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
                >
                  <ChevronUp size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    setSelectedRoomId(null);
                    setShowRoute(false);
                    setIsCardCompact(false);
                  }}
                  aria-label="Cerrar sala"
                  title="Cerrar"
                  className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* CAPA 2: FICHA EXPANDIDA CON INTERPOLACIÓN DE ALTURA Y CROSSFADE ÓPTICO */}
            <div
              aria-hidden={isCardCompact}
              style={{
                gridTemplateRows: isCardCompact ? '0fr' : '1fr'
              }}
              className="mnac-island-grid grid"
            >
              <div className="overflow-hidden">
                <div
                  data-hidden={isCardCompact ? 'true' : 'false'}
                  className={`mnac-island-expanded relative p-4 sm:p-5 pt-2.5 space-y-4 ${
                    isCardCompact
                      ? 'opacity-0 scale-[0.97] blur-[3px] pointer-events-none'
                      : 'opacity-100 scale-100 blur-0 pointer-events-auto'
                  }`}
                >
                  {/* Asa táctil superior (tocar reduce a Isla de 1 línea) */}
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={() => {
                      hapticService.light();
                      setIsCardCompact(true);
                    }}
                    aria-label="Reducir a barra compacta"
                    title="Reducir a 1 línea"
                    className="w-full py-1 flex justify-center group"
                  >
                    <span className="w-9 h-1 rounded-full bg-white/25 group-hover:bg-white/45 transition-colors" />
                  </button>

                  {/* Controles superiores derechos: Minimizar a Isla + Cerrar */}
                  <div
                    data-no-drag="true"
                    className="absolute top-3.5 right-3.5 flex items-center gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        hapticService.light();
                        setIsCardCompact(true);
                      }}
                      aria-label="Reducir ventana a una línea"
                      title="Reducir a 1 línea"
                      className="w-8 h-8 bg-white/10 hover:bg-white/15 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
                    >
                      <ChevronDown size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        hapticService.light();
                        setSelectedRoomId(null);
                        setShowRoute(false);
                        setIsCardCompact(false);
                      }}
                      aria-label="Cerrar detalle"
                      className="w-8 h-8 bg-white/10 hover:bg-white/15 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="flex gap-3.5 pr-16">
                    {activeRoomData.image ? (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-mnac-bg border border-white/10 shrink-0">
                        <OptimizedImage
                          src={activeRoomData.image}
                          alt={activeRoomData.title}
                          aspectRatio="aspect-square"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-mnac-bg border border-white/10 flex items-center justify-center text-mnac-accent shrink-0">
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
                    <div className="p-3.5 rounded-2xl bg-mnac-bg/90 border border-mnac-accent/40 space-y-1.5 animate-crossfade">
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

                  {/* Action Buttons (44px+ comfortable tap height) */}
                  <div className="flex gap-2.5" data-no-drag="true">
                    <button
                      type="button"
                      onClick={() => {
                        hapticService.medium();
                        const enabling = !showRoute;
                        setShowRoute(enabling);
                        if (enabling) {
                          // Al activar Cómo Llegar, se pliega suavemente a Isla tras un instante breve o deja ver el camino limpio
                          setIsCardCompact(true);
                        }
                      }}
                      className={`flex-1 min-h-[44px] py-3 px-4 rounded-full text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all border ${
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
                        onClick={() => hapticService.light()}
                        className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-mnac-bg border border-white/15 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 hover:border-white/30 active:scale-95 transition-all"
                      >
                        Ver Obra <ArrowRight size={15} />
                      </Link>
                    ) : activeRoomData.tourFilter ? (
                      <Link
                        to={`/tours?filter=${activeRoomData.tourFilter}`}
                        onClick={() => hapticService.light()}
                        className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-mnac-bg border border-white/15 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 hover:border-white/30 active:scale-95 transition-all"
                      >
                        Itinerarios <ArrowRight size={15} />
                      </Link>
                    ) : (
                      <Link
                        to="/visit"
                        onClick={() => hapticService.light()}
                        className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-mnac-bg border border-white/15 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 hover:border-white/30 active:scale-95 transition-all"
                      >
                        Info Visita <ArrowRight size={15} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default MapPage;
