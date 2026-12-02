import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { TOURS_DATA } from '../data/tours';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS, LEVEL_INFO } from '../data/museumMap';
import {
  generateTourScript,
  textToSpeech,
  getPreloadedAudioPath,
  getVoiceDisplayName,
  TTS_VOICES,
  TtsVoiceName
} from '../services/geminiService';
import { Itinerary, UserRole } from '../types';
import {
  X,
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
import { hapticService } from '../services/hapticService';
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

const SPEEDS = [0.9, 1, 1.2] as const;

function pickBestSpanishVoice(): { voice: SpeechSynthesisVoice | null; label: string } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, label: 'Texto' };
  }
  const voices = window.speechSynthesis.getVoices();
  const esVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (esVoices.length === 0) return { voice: null, label: 'Voz del Sistema' };

  const preferredKeywords = [
    'natural',
    'neural',
    'enhanced',
    'premium',
    'mónica',
    'monica',
    'jorge',
    'paulina',
    'luciana',
    'elena',
    'google español'
  ];

  const scored = esVoices
    .map((v) => {
      const nameLower = v.name.toLowerCase();
      let score = v.lang.toLowerCase() === 'es-es' ? 10 : 5;
      preferredKeywords.forEach((kw, idx) => {
        if (nameLower.includes(kw)) score += 30 - idx;
      });
      if (!v.localService) score += 8;
      return { v, score };
    })
    .sort((a, b) => b.score - a.score);

  const chosen = scored[0].v;
  return { voice: chosen, label: chosen.name.replace(/Apple |Microsoft |Google /g, '').slice(0, 22) };
}

const TourPlayer: React.FC<TourPlayerProps> = ({ userRole }) => {
  const { tourId } = useParams<{ tourId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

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

  useEffect(() => {
    const stateTour = (location.state as any)?.customTour;
    if (tourId === 'custom') {
      if (stateTour) {
        setCurrentTour(stateTour);
        setCurrentStopIndex(0);
        return;
      }
      const stored = localStorage.getItem('custom_tour_data');
      if (stored) {
        setCurrentTour(JSON.parse(stored));
        setCurrentStopIndex(0);
      } else {
        navigate('/tours');
      }
    } else {
      setCurrentTour(TOURS_DATA.find((t) => t.id === tourId));
      setCurrentStopIndex(0);
    }
  }, [tourId, navigate, location.state]);

  const [currentStopIndex, setCurrentStopIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'artwork' | 'map'>('artwork');

  // Audio & Voice state
  const [selectedVoice, setSelectedVoice] = useState<TtsVoiceName>('Aoede');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [script, setScript] = useState<string>('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [voiceEngineLabel, setVoiceEngineLabel] = useState<string>('Voz Neuronal · Elvira');

  const [isGeneratingScript, setIsGeneratingScript] = useState(true);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [progress, setProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);

  // Retener montaje del popover Narrador & Velocidad para salida simétrica (Item #6)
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

  const audioRef = useRef<HTMLAudioElement | null>(null);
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
  const scriptCacheRef = useRef<Map<string, string>>(new Map());
  const speechTimerRef = useRef<number | null>(null);
  const usingSpeechFallbackRef = useRef(false);

  const currentArtworkId = currentTour?.stops[currentStopIndex];
  const currentArtwork = ARTWORKS_DATA.find((a) => a.id === currentArtworkId);
  const currentLocation = currentArtworkId ? ARTWORK_LOCATIONS[currentArtworkId] : undefined;

  const nextArtworkId =
    currentTour && currentStopIndex < currentTour.stops.length - 1
      ? currentTour.stops[currentStopIndex + 1]
      : undefined;
  const nextArtwork = nextArtworkId ? ARTWORKS_DATA.find((a) => a.id === nextArtworkId) : undefined;
  const nextLocation = nextArtworkId ? ARTWORK_LOCATIONS[nextArtworkId] : undefined;

  // Build map points & ordered tour path for HairlineMuseumMap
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

  // Keep map floor aligned with current stop
  useEffect(() => {
    if (currentLocation) {
      setMapLevel(currentLocation.level);
    }
  }, [currentStopIndex, currentLocation]);

  const stopSpeechSynthesis = () => {
    if (speechTimerRef.current) {
      window.clearInterval(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const startSpeechFallback = (textToRead: string, speed: number) => {
    stopSpeechSynthesis();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    usingSpeechFallbackRef.current = true;
    const { voice, label } = pickBestSpanishVoice();
    setVoiceEngineLabel(`Voz Neuronal · ${label}`);

    const utterance = new SpeechSynthesisUtterance(textToRead);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'es-ES';
    utterance.rate = speed;
    utterance.pitch = 1.0;

    const estimatedMs = Math.max(4000, (textToRead.length / 13) * 1000 / speed);
    const startTs = performance.now();

    speechTimerRef.current = window.setInterval(() => {
      const pct = Math.min(98, ((performance.now() - startTs) / estimatedMs) * 100);
      setProgress(pct);
    }, 150);

    utterance.onend = () => {
      if (speechTimerRef.current) window.clearInterval(speechTimerRef.current);
      setIsPlaying(false);
      setProgress(100);
    };
    utterance.onerror = () => {
      if (speechTimerRef.current) window.clearInterval(speechTimerRef.current);
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  };

  // Load stop script + TTS audio & preload next stop
  useEffect(() => {
    if (!currentArtwork) return;
    let cancelled = false;
    let createdBlobUrl: string | null = null;

    const loadContent = async () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      stopSpeechSynthesis();
      usingSpeechFallbackRef.current = false;
      setIsPlaying(false);
      setAudioUrl(null);
      setProgress(0);

      const narratorName = getVoiceDisplayName(selectedVoice);
      const preloadedUrl = getPreloadedAudioPath(currentArtwork.id, selectedVoice);
      let hasPreloadedAudio = false;
      try {
        const headRes = await fetch(preloadedUrl, { method: 'HEAD' });
        const contentType = headRes.headers.get('content-type') || '';
        hasPreloadedAudio = headRes.ok && !contentType.includes('text/html');
      } catch {
        hasPreloadedAudio = false;
      }
      if (cancelled) return;

      if (hasPreloadedAudio) {
        const curatedScript = `${currentArtwork.title}, de ${currentArtwork.artist}, año ${currentArtwork.year}. ${currentArtwork.description}`;
        setScript(curatedScript);
        setIsGeneratingScript(false);
        usingSpeechFallbackRef.current = false;
        setVoiceEngineLabel(`Voz Neuronal · ${narratorName}`);
        setAudioUrl(preloadedUrl);
        setIsPlaying(true);
        setIsGeneratingAudio(false);
        return;
      }

      const cacheKey = `${currentArtwork.id}-${userRole || 'visitor'}`;
      let text = scriptCacheRef.current.get(cacheKey);
      if (!text) {
        setIsGeneratingScript(true);
        text = await generateTourScript(currentArtwork, userRole);
        if (cancelled) return;
        scriptCacheRef.current.set(cacheKey, text);
      }
      setScript(text);
      setIsGeneratingScript(false);

      // Generate expressive Gemini TTS audio
      setIsGeneratingAudio(true);
      const url = await textToSpeech(text, selectedVoice);
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }

      if (url) {
        createdBlobUrl = url;
        usingSpeechFallbackRef.current = false;
        setVoiceEngineLabel(`Gemini 2.5 TTS · ${narratorName}`);
        setAudioUrl(url);
        setIsPlaying(true);
      } else {
        // Fallback to best Spanish neural browser voice (never silent)
        startSpeechFallback(text, playbackSpeed);
      }
      setIsGeneratingAudio(false);

      // Preload next stop script in background
      if (nextArtwork) {
        const nextKey = `${nextArtwork.id}-${userRole || 'visitor'}`;
        if (!scriptCacheRef.current.has(nextKey)) {
          generateTourScript(nextArtwork, userRole).then((nextText) => {
            scriptCacheRef.current.set(nextKey, nextText);
          });
        }
      }
    };

    loadContent();

    return () => {
      cancelled = true;
      stopSpeechSynthesis();
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
    };
  }, [currentStopIndex, currentArtwork, userRole, selectedVoice]);

  // Sync HTML5 audio playback & speed
  useEffect(() => {
    if (!audioRef.current || usingSpeechFallbackRef.current) return;
    audioRef.current.playbackRate = playbackSpeed;

    if (isPlaying) {
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => setIsPlaying(false));
      }
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, audioUrl, playbackSpeed]);

  const handleTimeUpdate = () => {
    if (audioRef.current && audioRef.current.duration) {
      setAudioDuration(audioRef.current.duration);
      if (!isScrubbing) {
        const p = (audioRef.current.currentTime / audioRef.current.duration) * 100;
        setProgress(p || 0);
      }
    }
  };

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
    setProgress(ratio * 100);
    if (audioRef.current && audioRef.current.duration) {
      audioRef.current.currentTime = ratio * audioRef.current.duration;
    }
  };

  // --- SWIPE HORIZONTAL 1:1 ENTRE PARADAS CON REBOTE ELÁSTICO GSAP ---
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
    const velocity = lastDx / elapsed; // px/ms

    if ((lastDx < -65 || velocity < -0.4) && currentStopIndex < currentTour.stops.length - 1) {
      handleNext();
    } else if ((lastDx > 65 || velocity > 0.4) && currentStopIndex > 0) {
      handlePrev();
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setProgress(100);
  };

  const togglePlay = () => {
    if (isGeneratingScript || isGeneratingAudio) return;
    hapticService.light();

    if (usingSpeechFallbackRef.current) {
      if (isPlaying) {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.pause();
        }
        setIsPlaying(false);
      } else {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          setIsPlaying(true);
        } else if (script) {
          startSpeechFallback(script, playbackSpeed);
        }
      }
      return;
    }

    setIsPlaying((prev) => !prev);
  };

  const handleSelectStop = (index: number) => {
    if (!currentTour || index < 0 || index >= currentTour.stops.length) return;
    hapticService.light();
    setCurrentStopIndex(index);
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

  if (!currentTour || !currentArtwork) {
    return (
      <div className="text-white p-8 flex items-center justify-center h-[100dvh] bg-mnac-bg">
        <Loader2 className="animate-spin mr-2 text-mnac-accent" /> Cargando ruta...
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-mnac-bg text-mnac-textPrimary flex flex-col animate-fade-in">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onLoadedMetadata={() => {
            if (audioRef.current?.duration) setAudioDuration(audioRef.current.duration);
          }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleAudioEnded}
        />
      )}

      {/* BACKGROUND ARTWORK WITH KEYED CROSSFADE (Item #3) */}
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

      {/* TOP BAR: STOP BADGE, SLIDING VIEW PILL (OBRA | MAPA), CLOSE */}
      <div className="relative z-30 flex justify-between items-center gap-3 px-4 pt-safe pb-3 sm:px-6 md:px-8">
        <div className="flex items-center gap-2 bg-mnac-surface/90 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/10">
          <div className="w-2 h-2 rounded-full bg-mnac-accent animate-pulse" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-white tabular-nums">
            {currentStopIndex + 1} / {currentTour.stops.length}
          </span>
        </div>

        {/* Sliding Pill Switcher: Obra | Mapa de Ruta */}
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

        <button
          onClick={() => {
            hapticService.light();
            stopSpeechSynthesis();
            navigate(-1);
          }}
          aria-label="Cerrar recorrido"
          className="w-11 h-11 flex items-center justify-center rounded-full bg-mnac-surface/90 hover:bg-white/15 backdrop-blur-md active:scale-90 transition-transform border border-white/10 text-white shrink-0"
        >
          <X size={20} />
        </button>
      </div>

      {/* MIDDLE AREA: SWITCHES CLEANLY BETWEEN ARTWORK (WITH 1:1 SWIPE) & INTERACTIVE ROUTE MAP */}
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
                <span>{currentLocation.roomCode} · {currentLocation.wing}</span>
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
          {/* Interactive Tour Blueprint */}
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

            {/* Level Pill on Map */}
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

          {/* Next-Stop Wayfinding Strip & Stop Selector */}
          <div className="px-4 sm:px-6 pb-3 space-y-2.5 max-w-4xl mx-auto w-full">
            {nextArtwork && nextLocation ? (
              <div className="p-3.5 rounded-2xl bg-mnac-surface/95 border border-white/12 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-mnac-accent mb-0.5">
                    <Navigation size={11} /> Siguiente parada ({currentStopIndex + 2}/{currentTour.stops.length}) · {nextLocation.walkTime}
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

            {/* Tap-to-jump Stop Pills */}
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
        {/* Magnetic Audio Scrubber with 36px Hitbox & Live Time Pill (Item C) */}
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
          {/* Floating Live Time Pill while scrubbing */}
          {isScrubbing && audioDuration > 0 && (
            <div
              style={{
                left: `${Math.max(8, Math.min(92, progress))}%`
              }}
              className="absolute -top-7 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/90 border border-white/15 text-[10px] font-mono font-bold text-white tabular-nums shadow-xl pointer-events-none whitespace-nowrap"
            >
              {formatSeconds((progress / 100) * audioDuration)} / {formatSeconds(audioDuration)}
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
                width: `${progress}%`,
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
          {/* Script Preview (Compact in Map mode, Full in Artwork mode) */}
          <div className={`${viewMode === 'map' ? 'mb-3' : 'mb-5 min-h-[64px]'} flex items-center justify-center`}>
            {isGeneratingScript ? (
              <div className="flex items-center gap-2.5 text-mnac-accent animate-pulse">
                <Sparkles size={16} />
                <span className="text-xs font-bold uppercase tracking-widest">Preparando narración...</span>
              </div>
            ) : (
              <p
                key={currentArtwork.id}
                className={`text-center text-mnac-textPrimary/90 leading-relaxed font-light max-w-2xl mx-auto animate-crossfade ${
                  viewMode === 'map' ? 'text-xs line-clamp-2' : 'text-sm md:text-base line-clamp-3 md:line-clamp-none'
                }`}
              >
                "{script}"
              </p>
            )}
          </div>

          {/* Voice & Speed Popover Anchored to Bottom-Right Trigger (Item #6) */}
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
                        setPlaybackSpeed(spd);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums border active:scale-95 transition-all ${
                        playbackSpeed === spd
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
                      setSelectedVoice(v.id);
                    }}
                    className={`p-2.5 rounded-xl border text-left active:scale-[0.98] transition-all ${
                      selectedVoice === v.id
                        ? 'bg-mnac-accent/15 border-mnac-accent text-white'
                        : 'bg-mnac-surface border-white/10 text-mnac-textSecondary hover:text-white'
                    }`}
                  >
                    <span className="block text-xs font-bold">{v.label}</span>
                    <span className="block text-[10px] opacity-80">{v.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Playback Controls with Morphing Play/Pause */}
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
              onClick={togglePlay}
              disabled={isGeneratingScript || isGeneratingAudio}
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

          {/* Footer Metadata + Contextual Palau Question + Voice Switcher Trigger */}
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
                    if (isPlaying) {
                      audioRef.current?.pause();
                      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                      setIsPlaying(false);
                    }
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
              <span className="truncate max-w-[140px] sm:max-w-[175px]">{voiceEngineLabel}</span>
              <SlidersHorizontal size={11} className="opacity-70" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourPlayer;
