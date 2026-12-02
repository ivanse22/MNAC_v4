import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { TOURS_DATA } from '../data/tours';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS, LEVEL_INFO } from '../data/museumMap';
import { TTS_VOICES } from '../services/geminiService';
import { Itinerary, UserRole } from '../types';
import {
  X,
  ChevronDown,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Sparkles,
  MapPin,
  Volume2,
  Loader2,
  Map as MapIcon,
  Image as ImageIcon,
  Navigation,
  SlidersHorizontal
} from 'lucide-react';
import HairlineMuseumMap, { MuseumPoint } from '../components/HairlineMuseumMap';
import AudioTranscript from '../components/AudioTranscript';
import OfflineTourButton from '../components/OfflineTourButton';
import { hapticService } from '../services/hapticService';
import { useAmbientAudio } from '../contexts/AmbientAudioContext';
import {
  gsap,
  prefersReducedMotion,
  pressSquash,
  releaseRebound,
  useMagneticHover
} from '../lib/gsapMotion';

interface TourPlayerProps {
  userRole: UserRole;
}

const SPEEDS = [0.9, 1, 1.2];

const TourPlayer: React.FC<TourPlayerProps> = ({ userRole }) => {
  const { tourId } = useParams<{ tourId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const ambientAudio = useAmbientAudio();

  const [currentTour, setCurrentTour] = useState<Itinerary | undefined>(() => {
    const stateTour = (location.state as { customTour?: Itinerary } | null)?.customTour;
    if (tourId === 'custom' && stateTour) return stateTour;
    if (tourId === 'custom' && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('custom_tour_data');
        if (stored) return JSON.parse(stored) as Itinerary;
      } catch {
        // Ignore parse error
      }
    }
    return TOURS_DATA.find((t) => t.id === tourId);
  });

  // Si regresamos desde la Isla Ambiental al mismo tour, mantener la parada exacta sin reiniciar
  const [currentStopIndex, setCurrentStopIndex] = useState<number>(() => {
    if (currentTour && ambientAudio.activeTour?.id === currentTour.id) {
      return ambientAudio.stopIndex;
    }
    return 0;
  });

  useEffect(() => {
    const stateTour = (location.state as { customTour?: Itinerary } | null)?.customTour;
    if (tourId === 'custom') {
      if (stateTour) {
        setCurrentTour(stateTour);
        if (ambientAudio.activeTour?.id !== stateTour.id) setCurrentStopIndex(0);
        return;
      }
      const stored = localStorage.getItem('custom_tour_data');
      if (stored) {
        const parsed = JSON.parse(stored) as Itinerary;
        setCurrentTour(parsed);
        if (ambientAudio.activeTour?.id !== parsed.id) setCurrentStopIndex(0);
      } else {
        navigate('/tours');
      }
    } else {
      const found = TOURS_DATA.find((t) => t.id === tourId);
      setCurrentTour(found);
      if (found && ambientAudio.activeTour?.id === found.id) {
        setCurrentStopIndex(ambientAudio.stopIndex);
      } else {
        setCurrentStopIndex(0);
      }
    }
  }, [tourId, navigate, location.state]);

  // Sincronizar con cambios de parada disparados desde AmbientAudioContext
  useEffect(() => {
    if (currentTour && ambientAudio.activeTour?.id === currentTour.id) {
      setCurrentStopIndex(ambientAudio.stopIndex);
    }
  }, [ambientAudio.stopIndex, ambientAudio.activeTour?.id, currentTour]);

  // Iniciar o continuar reproducción en el motor global persistente
  useEffect(() => {
    if (!currentTour) return;
    ambientAudio.startTourPlayback(currentTour, currentStopIndex, userRole);
  }, [currentTour, currentStopIndex, userRole]);

  const [viewMode, setViewMode] = useState<'artwork' | 'map'>('artwork');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPreviewPct, setScrubPreviewPct] = useState(0);

  const [renderVoicePopover, setRenderVoicePopover] = useState(false);
  const [voicePopoverActive, setVoicePopoverActive] = useState(false);

  useEffect(() => {
    if (showVoiceSettings) {
      setRenderVoicePopover(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVoicePopoverActive(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setVoicePopoverActive(false);
      const timer = window.setTimeout(() => setRenderVoicePopover(false), 150);
      return () => window.clearTimeout(timer);
    }
  }, [showVoiceSettings]);

  // Map view state
  const [mapLevel, setMapLevel] = useState<0 | 1>(0);
  const [mapScale, setMapScale] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });

  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const artworkStageRef = useRef<HTMLDivElement | null>(null);
  const playBtnRef = useRef<HTMLButtonElement | null>(null);
  useMagneticHover(playBtnRef, 0.24);

  useEffect(() => {
    if (viewMode !== 'artwork' || !artworkStageRef.current || prefersReducedMotion()) return;
    const items = artworkStageRef.current.children;
    gsap.fromTo(
      items,
      { y: 12, opacity: 0, filter: 'blur(3px)' },
      {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.42,
        stagger: 0.05,
        ease: 'power3.out'
      }
    );
  }, [currentStopIndex, viewMode]);

  const swipeRef = useRef<{
    active: boolean;
    lockedAxis: 'none' | 'x' | 'y';
    startX: number;
    startY: number;
    startTime: number;
    lastDx: number;
  }>({ active: false, lockedAxis: 'none', startX: 0, startY: 0, startTime: 0, lastDx: 0 });

  const currentArtworkId = currentTour?.stops[currentStopIndex];
  const currentArtwork = ARTWORKS_DATA.find((a) => a.id === currentArtworkId);
  const currentLocation = currentArtworkId ? ARTWORK_LOCATIONS[currentArtworkId] : undefined;

  useEffect(() => {
    if (currentLocation) {
      setMapLevel(currentLocation.level);
    }
  }, [currentLocation]);

  const nextArtworkId =
    currentTour && currentStopIndex < currentTour.stops.length - 1
      ? currentTour.stops[currentStopIndex + 1]
      : undefined;
  const nextArtwork = nextArtworkId ? ARTWORKS_DATA.find((a) => a.id === nextArtworkId) : undefined;
  const nextLocation = nextArtworkId ? ARTWORK_LOCATIONS[nextArtworkId] : undefined;

  const { tourMapPoints, tourRoutePoints } = useMemo(() => {
    if (!currentTour) return { tourMapPoints: [], tourRoutePoints: [] };
    const pts: MuseumPoint[] = [];
    const route: { id: string; level: 0 | 1; x: number; y: number }[] = [];

    currentTour.stops.forEach((stopId, idx) => {
      const art = ARTWORKS_DATA.find((a) => a.id === stopId);
      const loc = ARTWORK_LOCATIONS[stopId];
      if (!art || !loc) return;
      pts.push({
        id: stopId,
        level: loc.level,
        category: idx === currentStopIndex ? 'art' : 'service',
        roomCode: `Parada ${idx + 1} · ${loc.roomCode}`,
        wing: loc.wing,
        title: art.title,
        subtitle: art.artist,
        desc: art.description,
        directions: loc.directions,
        walkTime: loc.walkTime,
        x: loc.x,
        y: loc.y,
        artworkId: art.id,
        image: art.imageUrl
      });
      route.push({ id: stopId, level: loc.level, x: loc.x, y: loc.y });
    });

    return { tourMapPoints: pts, tourRoutePoints: route };
  }, [currentTour, currentStopIndex]);

  const formatSeconds = (secs: number) => {
    if (!Number.isFinite(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const seekAtClientX = (clientX: number) => {
    const bar = scrubberRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const pct = ratio * 100;
    setScrubPreviewPct(pct);
    ambientAudio.seekToPercent(pct);
  };

  const handleSelectStop = (index: number) => {
    if (!currentTour || index < 0 || index >= currentTour.stops.length) return;
    hapticService.light();
    setCurrentStopIndex(index);
    ambientAudio.selectStop(index);
  };

  const handleNext = () => {
    if (currentTour && currentStopIndex < currentTour.stops.length - 1) {
      handleSelectStop(currentStopIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentStopIndex > 0) {
      handleSelectStop(currentStopIndex - 1);
    }
  };

  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1 || (e.target as HTMLElement).closest('button, a')) return;
    if (artworkStageRef.current) gsap.killTweensOf(artworkStageRef.current);
    swipeRef.current = {
      active: true,
      lockedAxis: 'none',
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: performance.now(),
      lastDx: 0
    };
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!swipeRef.current.active || e.touches.length !== 1 || !currentTour) return;
    const dx = e.touches[0].clientX - swipeRef.current.startX;
    const dy = e.touches[0].clientY - swipeRef.current.startY;

    if (swipeRef.current.lockedAxis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      swipeRef.current.lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (swipeRef.current.lockedAxis !== 'x') return;

    const atFirst = currentStopIndex === 0 && dx > 0;
    const atLast = currentStopIndex === currentTour.stops.length - 1 && dx < 0;
    const effectiveDx = atFirst || atLast ? dx * 0.18 : dx;
    swipeRef.current.lastDx = dx;

    if (artworkStageRef.current) {
      gsap.set(artworkStageRef.current, { x: effectiveDx });
    }
  };

  const handleStageTouchEnd = () => {
    if (!swipeRef.current.active || !currentTour) return;
    const { lockedAxis, lastDx, startTime } = swipeRef.current;
    swipeRef.current.active = false;

    if (artworkStageRef.current) {
      gsap.to(artworkStageRef.current, {
        x: 0,
        duration: 0.55,
        ease: 'elastic.out(1.1, 0.48)'
      });
    }

    if (lockedAxis !== 'x') return;

    const elapsed = Math.max(1, performance.now() - startTime);
    const velocity = lastDx / elapsed;

    if ((lastDx < -65 || velocity < -0.4) && currentStopIndex < currentTour.stops.length - 1) {
      handleNext();
    } else if ((lastDx > 65 || velocity > 0.4) && currentStopIndex > 0) {
      handlePrev();
    }
  };

  if (!currentTour || !currentArtwork) {
    return (
      <div className="text-white p-8 flex items-center justify-center h-[100dvh] bg-mnac-bg">
        <Loader2 className="animate-spin mr-2 text-mnac-accent" /> Cargando ruta...
      </div>
    );
  }

  const displayedProgress = isScrubbing ? scrubPreviewPct : ambientAudio.progress;
  const audioDuration = ambientAudio.duration;
  const isPlaying = ambientAudio.isPlaying;
  const isGeneratingAudio = ambientAudio.isLoadingAudio;
  const script =
    ambientAudio.script ||
    `${currentArtwork.title}, de ${currentArtwork.artist}, año ${currentArtwork.year}. ${currentArtwork.description}`;

  return (
    <div className="fixed inset-0 z-[100] bg-mnac-bg text-mnac-textPrimary flex flex-col animate-fade-in">
      {/* BACKGROUND ARTWORK WITH KEYED CROSSFADE */}
      <div
        className={`absolute inset-0 z-0 transition-opacity duration-300 ${
          viewMode === 'artwork' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <img
          key={currentArtwork.id}
          src={currentArtwork.imageUrl}
          alt={currentArtwork.title}
          className="w-full h-full object-cover opacity-55 animate-crossfade"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-mnac-bg via-mnac-bg/45 to-black/50" />
      </div>

      {/* TOP BAR: STOP BADGE, SLIDING VIEW PILL (OBRA | MAPA), MINIMIZE TO ISLAND & CLOSE */}
      <div className="relative z-30 flex justify-between items-center gap-3 px-4 pt-safe pb-3 sm:px-6 md:px-8">
        <div className="flex items-center gap-2 bg-mnac-surface/90 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/10">
          <div className="w-2 h-2 rounded-full bg-mnac-accent animate-pulse" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-white tabular-nums">
            {currentStopIndex + 1} / {currentTour.stops.length}
          </span>
        </div>

        {/* Sliding Pill Switcher: Obra | Mapa */}
        <div className="relative grid grid-cols-2 p-1 rounded-full bg-mnac-surface/90 backdrop-blur-md border border-white/10">
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-mnac-accent shadow transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-events-none"
            style={{ transform: viewMode === 'artwork' ? 'translateX(0%)' : 'translateX(100%)' }}
          />
          <button
            onClick={() => {
              hapticService.light();
              setViewMode('artwork');
            }}
            className={`relative z-10 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
              viewMode === 'artwork' ? 'text-white' : 'text-mnac-textSecondary hover:text-white'
            }`}
          >
            <ImageIcon size={13} /> Obra
          </button>
          <button
            onClick={() => {
              hapticService.light();
              setViewMode('map');
            }}
            className={`relative z-10 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
              viewMode === 'map' ? 'text-white' : 'text-mnac-textSecondary hover:text-white'
            }`}
          >
            <MapIcon size={13} /> Mapa
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Minimizar a Isla Ambiental (sigue sonando mientras navegas) */}
          <button
            type="button"
            onPointerDown={(e) => pressSquash(e.currentTarget)}
            onPointerUp={(e) => releaseRebound(e.currentTarget)}
            onPointerLeave={(e) => releaseRebound(e.currentTarget)}
            onClick={() => {
              hapticService.light();
              navigate(-1);
            }}
            aria-label="Minimizar a Isla de Audio"
            title="Minimizar y seguir escuchando"
            className="w-10 h-10 flex items-center justify-center rounded-full bg-mnac-surface/90 hover:bg-white/15 backdrop-blur-md border border-white/10 text-white"
          >
            <ChevronDown size={19} />
          </button>

          <button
            type="button"
            onPointerDown={(e) => pressSquash(e.currentTarget)}
            onPointerUp={(e) => releaseRebound(e.currentTarget)}
            onPointerLeave={(e) => releaseRebound(e.currentTarget)}
            onClick={() => {
              hapticService.light();
              ambientAudio.dismissAudio();
              navigate(-1);
            }}
            aria-label="Finalizar recorrido"
            title="Cerrar recorrido"
            className="w-10 h-10 flex items-center justify-center rounded-full bg-mnac-surface/90 hover:bg-white/15 backdrop-blur-md border border-white/10 text-white"
          >
            <X size={19} />
          </button>
        </div>
      </div>

      {/* MIDDLE AREA */}
      {viewMode === 'artwork' ? (
        <div
          onTouchStart={handleStageTouchStart}
          onTouchMove={handleStageTouchMove}
          onTouchEnd={handleStageTouchEnd}
          style={{ touchAction: 'pan-y' }}
          className="flex-1 relative z-10 flex flex-col justify-end pb-6 px-5 sm:px-8 md:px-16 overflow-hidden select-none"
        >
          <div
            ref={artworkStageRef}
            key={currentArtwork.id}
            className="max-w-4xl mx-auto w-full animate-crossfade will-change-transform"
          >
            {currentLocation && (
              <button
                onClick={() => {
                  hapticService.light();
                  setViewMode('map');
                }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-mnac-surface/90 backdrop-blur-md border border-white/15 text-[11px] font-bold uppercase tracking-wider text-white mb-4 active:scale-95 transition-transform"
              >
                <MapPin size={13} className="text-mnac-accent" />
                <span>
                  {currentLocation.roomCode} · {currentLocation.wing}
                </span>
                <span className="text-mnac-accent">Ver mapa →</span>
              </button>
            )}
            <h1 className="font-serif italic text-4xl sm:text-5xl md:text-7xl mb-2 text-white leading-[1.05]">
              {currentArtwork.title}
            </h1>
            <p className="text-mnac-secondary text-sm md:text-lg font-normal tracking-wide tabular-nums">
              {currentArtwork.artist} · {currentArtwork.year}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 relative z-10 flex flex-col overflow-hidden animate-crossfade">
          <div className="flex-1 relative min-h-0">
            <HairlineMuseumMap
              points={tourMapPoints}
              activeLevel={mapLevel}
              explodedView={false}
              selectedId={currentArtwork.id}
              onSelectPoint={(stopId) => {
                const idx = currentTour.stops.indexOf(stopId);
                if (idx !== -1) handleSelectStop(idx);
              }}
              scale={mapScale}
              onScaleChange={setMapScale}
              pan={mapPan}
              onPanChange={setMapPan}
              showRoute={true}
              tourRoutePoints={tourRoutePoints}
            />

            <div className="absolute top-2 left-4 right-4 flex items-center justify-between pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-1 bg-mnac-surface/95 backdrop-blur-md border border-white/15 rounded-full p-1">
                {([0, 1] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => {
                      hapticService.light();
                      setMapLevel(lvl);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                      mapLevel === lvl ? 'bg-mnac-accent text-white' : 'text-mnac-textSecondary'
                    }`}
                  >
                    {LEVEL_INFO[lvl].short}
                  </button>
                ))}
              </div>
              <span className="px-3 py-1.5 rounded-full bg-mnac-surface/90 border border-white/10 text-[10px] font-mono text-mnac-secondary">
                {currentLocation ? currentLocation.roomCode : 'MNAC'}
              </span>
            </div>
          </div>

          <div className="px-4 sm:px-6 pb-3 space-y-2.5 max-w-4xl mx-auto w-full">
            {nextArtwork && nextLocation ? (
              <div className="p-3.5 rounded-2xl bg-mnac-surface/95 border border-white/12 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-mnac-accent mb-0.5 tabular-nums">
                    <Navigation size={11} /> Siguiente parada ({currentStopIndex + 2}/
                    {currentTour.stops.length}) · {nextLocation.walkTime}
                  </div>
                  <p className="text-xs font-semibold text-white truncate">
                    {nextArtwork.title} — {nextLocation.roomCode} ({nextLocation.wing})
                  </p>
                  <p className="text-[11px] text-mnac-textSecondary truncate mt-0.5">
                    {nextLocation.directions[0]}
                  </p>
                </div>
                <button
                  onClick={handleNext}
                  className="px-4 py-2 rounded-full bg-mnac-accent text-white text-[10px] font-bold uppercase tracking-wider shrink-0 active:scale-95 transition-transform"
                >
                  Ir →
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-mnac-surface/95 border border-emerald-400/25 text-xs text-emerald-300 font-medium text-center">
                Última parada del recorrido · Salida por Vestíbulo Norte (P0)
              </div>
            )}

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {tourMapPoints.map((pt, idx) => {
                const isCurrent = idx === currentStopIndex;
                return (
                  <button
                    key={pt.id}
                    onClick={() => handleSelectStop(idx)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-[11px] font-semibold border active:scale-95 transition-all tabular-nums ${
                      isCurrent
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-mnac-surface/90 text-mnac-textSecondary border-white/10 hover:text-white'
                    }`}
                  >
                    {idx + 1}. {pt.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM AUDIO PLAYER DOCK */}
      <div className="relative z-20 bg-mnac-surface/95 backdrop-blur-xl border-t border-white/10 px-5 pb-safe pt-5 md:px-12 rounded-t-2xl shadow-[0_-16px_40px_rgba(0,0,0,0.5)]">
        {/* Magnetic Audio Scrubber */}
        <div
          ref={scrubberRef}
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!audioDuration) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            hapticService.light();
            setIsScrubbing(true);
            seekAtClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!isScrubbing) return;
            seekAtClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (!isScrubbing) return;
            e.currentTarget.releasePointerCapture(e.pointerId);
            setIsScrubbing(false);
          }}
          onPointerCancel={() => setIsScrubbing(false)}
          className="absolute -top-4 left-0 w-full h-9 flex items-center cursor-pointer group z-30"
        >
          {isScrubbing && audioDuration > 0 && (
            <div
              style={{
                left: `${Math.max(8, Math.min(92, displayedProgress))}%`
              }}
              className="absolute -top-7 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/90 border border-white/15 text-[10px] font-mono font-bold text-white tabular-nums shadow-xl pointer-events-none whitespace-nowrap"
            >
              {formatSeconds((displayedProgress / 100) * audioDuration)} /{' '}
              {formatSeconds(audioDuration)}
            </div>
          )}

          <div
            className={`w-full bg-white/12 relative transition-[height] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              isScrubbing ? 'h-2.5' : 'h-1.5 group-hover:h-2'
            }`}
          >
            <div
              className="h-full bg-mnac-accent relative"
              style={{
                width: `${displayedProgress}%`,
                transition: isScrubbing ? 'none' : 'width 150ms linear'
              }}
            >
              <span
                className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isScrubbing ? 'scale-110' : 'scale-0 group-hover:scale-100'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto pb-3">
          <div
            className={`${
              viewMode === 'map' ? 'mb-3' : 'mb-5 min-h-[64px]'
            } flex items-center justify-center`}
          >
            {isGeneratingAudio ? (
              <div className="flex items-center gap-2.5 text-mnac-accent animate-pulse">
                <Sparkles size={16} />
                <span className="text-xs font-bold uppercase tracking-widest">
                  Preparando narración...
                </span>
              </div>
            ) : viewMode === 'map' ? (
              <p
                key={currentArtwork.id}
                className="text-center text-mnac-textPrimary/90 leading-relaxed font-light max-w-2xl mx-auto animate-crossfade text-xs line-clamp-2"
              >
                "{script}"
              </p>
            ) : (
              <AudioTranscript maxHeightClass="max-h-24" className="w-full max-w-2xl mx-auto" />
            )}
          </div>

          {renderVoicePopover && (
            <div
              style={{
                transformOrigin: 'bottom right',
                transition: voicePopoverActive
                  ? 'transform 180ms var(--ease-out), opacity 180ms var(--ease-out)'
                  : 'transform 140ms var(--ease-out), opacity 140ms var(--ease-out)'
              }}
              className={`mb-4 p-3.5 rounded-2xl bg-mnac-bg border border-white/10 space-y-3 ${
                voicePopoverActive
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 scale-[0.96] translate-y-1.5 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary">
                  Narrador & Velocidad
                </span>
                <div className="flex gap-1.5">
                  {SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      onClick={() => {
                        hapticService.light();
                        ambientAudio.setSpeed(spd);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums border active:scale-95 transition-all ${
                        ambientAudio.playbackSpeed === spd
                          ? 'bg-mnac-accent text-white border-mnac-accent'
                          : 'bg-mnac-surface text-mnac-textSecondary border-white/10'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {TTS_VOICES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      hapticService.light();
                      ambientAudio.setVoice(v.id);
                    }}
                    className={`p-2.5 rounded-xl border text-left active:scale-[0.98] transition-all ${
                      ambientAudio.selectedVoice === v.id
                        ? 'bg-mnac-accent/15 border-mnac-accent text-white'
                        : 'bg-mnac-surface border-white/10 text-mnac-textSecondary hover:text-white'
                    }`}
                  >
                    <span className="block text-xs font-bold">{v.label}</span>
                    <span className="block text-[10px] opacity-80">{v.desc}</span>
                  </button>
                ))}
              </div>

              <div className="pt-1">
                <OfflineTourButton tour={currentTour} variant="full" />
              </div>
            </div>
          )}

          {/* Main Playback Controls */}
          <div className="flex items-center justify-center gap-8 md:gap-12">
            <button
              onClick={handlePrev}
              disabled={currentStopIndex === 0}
              aria-label="Parada anterior"
              className="w-11 h-11 flex items-center justify-center text-mnac-textSecondary hover:text-white disabled:opacity-30 transition-[color,transform] duration-150 active:scale-90"
            >
              <SkipBack size={26} />
            </button>

            <button
              ref={playBtnRef}
              onPointerDown={(e) => pressSquash(e.currentTarget)}
              onPointerUp={(e) => releaseRebound(e.currentTarget)}
              onPointerLeave={(e) => releaseRebound(e.currentTarget)}
              onClick={() => {
                hapticService.light();
                ambientAudio.togglePlay();
              }}
              disabled={isGeneratingAudio}
              aria-label={isPlaying ? 'Pausar audioguía' : 'Reproducir audioguía'}
              className="relative w-16 h-16 bg-mnac-accent text-white rounded-full flex items-center justify-center shadow-lg disabled:opacity-50 will-change-transform"
            >
              {isGeneratingAudio ? (
                <Loader2 size={28} className="animate-spin text-white" />
              ) : (
                <>
                  <Pause
                    size={28}
                    fill="currentColor"
                    className={`absolute transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isPlaying ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                    }`}
                  />
                  <Play
                    size={28}
                    fill="currentColor"
                    className={`absolute ml-0.5 transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isPlaying ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
                    }`}
                  />
                </>
              )}
            </button>

            <button
              onClick={handleNext}
              disabled={currentStopIndex === currentTour.stops.length - 1}
              aria-label="Siguiente parada"
              className="w-11 h-11 flex items-center justify-center text-mnac-textSecondary hover:text-white disabled:opacity-30 transition-colors active:scale-90"
            >
              <SkipForward size={26} />
            </button>
          </div>

          <div className="mt-4 flex justify-between items-center gap-2 text-[11px] text-mnac-textSecondary font-semibold">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => {
                  hapticService.light();
                  setViewMode(viewMode === 'artwork' ? 'map' : 'artwork');
                }}
                className="flex items-center gap-1.5 hover:text-white transition-colors tabular-nums shrink-0"
              >
                <MapPin size={13} className="text-mnac-accent" />
                <span>{currentLocation ? currentLocation.roomCode : 'MNAC'}</span>
              </button>

              {currentArtwork && (
                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    if (isPlaying) ambientAudio.togglePlay();
                    window.dispatchEvent(
                      new CustomEvent('mnac-open-palau-sheet', {
                        detail: { artworkId: currentArtwork.id }
                      })
                    );
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-mnac-secondary hover:text-white transition-colors truncate"
                >
                  <Sparkles size={11} className="text-mnac-gold shrink-0" />
                  <span className="truncate">Duda</span>
                </button>
              )}
            </div>

            <button
              onClick={() => {
                hapticService.light();
                setShowVoiceSettings(!showVoiceSettings);
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-mnac-bg border border-white/10 hover:border-white/25 text-white transition-colors shrink-0"
            >
              <Volume2 size={13} className="text-mnac-accent" />
              <span className="truncate max-w-[140px] sm:max-w-[175px]">
                {ambientAudio.voiceEngineLabel}
              </span>
              <SlidersHorizontal size={11} className="opacity-70" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourPlayer;
