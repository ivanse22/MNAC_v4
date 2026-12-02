import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Play, Pause, SkipForward, X, ArrowUpRight } from 'lucide-react';
import { useAmbientAudio } from '../contexts/AmbientAudioContext';
import { hapticService } from '../services/hapticService';
import AudioTranscript from './AudioTranscript';
import { gsap, Flip, prefersReducedMotion, pressSquash, releaseRebound } from '../lib/gsapMotion';

const AmbientAudioIsland: React.FC = () => {
  const {
    activeArtwork,
    activeTour,
    stopIndex,
    isPlaying,
    progress,
    duration,
    currentTime,
    voiceEngineLabel,
    togglePlay,
    seekToPercent,
    nextStop,
    dismissAudio
  } = useAmbientAudio();

  const location = useLocation();
  const navigate = useNavigate();

  const [isExpanded, setIsExpanded] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const flipRef = useRef<Flip.FlipState | null>(null);
  const wasShownRef = useRef(false);

  // Ocultar la isla cuando el usuario ya está dentro del reproductor a pantalla completa
  const inFullTourPlayer = location.pathname.includes('/play');
  const shouldShow = Boolean(activeArtwork && !inFullTourPlayer);

  useEffect(() => {
    if (!shouldShow) setIsExpanded(false);
  }, [shouldShow]);

  const toggleExpanded = (next: boolean) => {
    if (next === isExpanded) return;
    if (shellRef.current && !prefersReducedMotion()) {
      flipRef.current = Flip.getState(shellRef.current, { props: 'borderRadius,boxShadow' });
    }
    setIsExpanded(next);
  };

  useLayoutEffect(() => {
    const shell = shellRef.current;
    if (!shell || prefersReducedMotion()) {
      wasShownRef.current = shouldShow;
      flipRef.current = null;
      return;
    }

    if (shouldShow && !wasShownRef.current) {
      wasShownRef.current = true;
      gsap.fromTo(
        shell,
        { y: -32, scale: 0.86, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: 'back.out(1.35)' }
      );
      return;
    }

    wasShownRef.current = shouldShow;
    if (!shouldShow) {
      flipRef.current = null;
      return;
    }

    if (flipRef.current) {
      const state = flipRef.current;
      flipRef.current = null;
      Flip.from(state, {
        duration: 0.46,
        ease: isExpanded ? 'mnacFluidSpring' : 'mnacIslandOut',
        scale: false,
        absolute: false
      });
    }
  }, [shouldShow, isExpanded]);

  if (!shouldShow || !activeArtwork) return null;

  const formatTime = (s: number) => {
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const circumference = 2 * Math.PI * 15;
  const dashOffset = circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;

  const handleOpenDestination = () => {
    hapticService.light();
    setIsExpanded(false);
    if (activeTour) {
      const targetId = activeTour.id === 'custom' ? 'custom' : activeTour.id;
      navigate(`/tour/${targetId}/play`, {
        state: activeTour.id === 'custom' ? { customTour: activeTour } : undefined
      });
    } else {
      navigate(`/artwork/${activeArtwork.id}`);
    }
  };

  return (
    <div className="fixed top-[72px] md:top-[84px] inset-x-0 z-[94] flex justify-center px-3 pointer-events-none">
      <div
        ref={shellRef}
        style={{ borderRadius: isExpanded ? '24px' : '999px' }}
        className={`pointer-events-auto bg-[#0d0d0d]/95 backdrop-blur-2xl border border-white/16 shadow-[0_18px_45px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.16)] overflow-hidden will-change-transform ${
          isExpanded ? 'w-[min(94vw,380px)] p-3.5' : 'w-[min(92vw,340px)] h-[46px] px-2'
        }`}
      >
        {!isExpanded ? (
          /* MODO CÁPSULA AMBIENTAL DE 1 LÍNEA (46px) */
          <div className="h-full flex items-center justify-between gap-2 whitespace-nowrap select-none">
            <button
              type="button"
              onClick={() => {
                hapticService.light();
                toggleExpanded(true);
              }}
              className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
            >
              {/* Miniatura circular con anillo SVG de progreso */}
              <div className="relative w-8 h-8 shrink-0 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="#F14A32"
                    strokeWidth="2.2"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <img
                  src={activeArtwork.imageUrl}
                  alt={activeArtwork.title}
                  className="w-6 h-6 rounded-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-white truncate">
                    {activeArtwork.title}
                  </span>
                  {activeTour && (
                    <span className="text-[10px] font-mono text-mnac-accent font-bold shrink-0 tabular-nums">
                      {stopIndex + 1}/{activeTour.stops.length}
                    </span>
                  )}
                </div>
              </div>
            </button>

            {/* Onda activa + Controles rápidos */}
            <div className="flex items-center gap-1 shrink-0">
              {isPlaying && (
                <div className="flex items-end gap-[2px] h-3 mr-1" aria-hidden="true">
                  <span className="w-[2px] h-full rounded-full bg-mnac-accent mnac-eq-bar-1" />
                  <span className="w-[2px] h-full rounded-full bg-mnac-accent mnac-eq-bar-2" />
                  <span className="w-[2px] h-full rounded-full bg-mnac-accent mnac-eq-bar-3" />
                </div>
              )}

              <button
                type="button"
                onPointerDown={(e) => pressSquash(e.currentTarget)}
                onPointerUp={(e) => releaseRebound(e.currentTarget)}
                onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                onClick={() => {
                  hapticService.light();
                  togglePlay();
                }}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/18 text-white flex items-center justify-center"
              >
                {isPlaying ? (
                  <Pause size={12} fill="currentColor" />
                ) : (
                  <Play size={12} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              {activeTour && stopIndex < activeTour.stops.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    nextStop();
                  }}
                  aria-label="Siguiente obra del tour"
                  className="w-7 h-7 rounded-full hover:bg-white/12 text-mnac-secondary hover:text-white flex items-center justify-center"
                >
                  <SkipForward size={13} />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  dismissAudio();
                }}
                aria-label="Cerrar audio"
                className="w-6 h-6 rounded-full hover:bg-white/12 text-mnac-textSecondary hover:text-white flex items-center justify-center"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        ) : (
          /* MODO DESPLEGADO DE LA ISLA DE AUDIO */
          <div className="space-y-3 select-none">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => toggleExpanded(false)}
                className="flex items-center gap-3 min-w-0 text-left flex-1"
              >
                <img
                  src={activeArtwork.imageUrl}
                  alt={activeArtwork.title}
                  className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-[9px] font-bold uppercase tracking-widest text-mnac-accent truncate">
                    {activeTour
                      ? `${activeTour.title} · ${stopIndex + 1}/${activeTour.stops.length}`
                      : voiceEngineLabel}
                  </span>
                  <h4 className="font-serif italic text-base text-white truncate">
                    {activeArtwork.title}
                  </h4>
                  <p className="text-[11px] text-mnac-textSecondary truncate">
                    {activeArtwork.artist}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOpenDestination}
                className="px-3 py-1.5 rounded-full bg-mnac-accent text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
              >
                <span>{activeTour ? 'Tour' : 'Obra'}</span>
                <ArrowUpRight size={12} />
              </button>
            </div>

            {/* Scrubber compacto */}
            <div className="space-y-1">
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = ((e.clientX - rect.left) / rect.width) * 100;
                  seekToPercent(pct);
                }}
                className="w-full h-2 rounded-full bg-white/12 overflow-hidden cursor-pointer"
              >
                <div
                  style={{ width: `${progress}%` }}
                  className="h-full bg-mnac-accent rounded-full transition-[width] duration-150 ease-linear"
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-mnac-textSecondary tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <AudioTranscript maxHeightClass="max-h-28" />

            <div className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={() => toggleExpanded(false)}
                className="text-[10px] font-bold uppercase tracking-wider text-mnac-textSecondary hover:text-white"
              >
                Minimizar
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    togglePlay();
                  }}
                  className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center active:scale-90 transition-transform"
                >
                  {isPlaying ? (
                    <Pause size={15} fill="currentColor" />
                  ) : (
                    <Play size={15} fill="currentColor" className="ml-0.5" />
                  )}
                </button>
                {activeTour && stopIndex < activeTour.stops.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      hapticService.light();
                      nextStop();
                    }}
                    className="px-3 py-1.5 rounded-full bg-white/10 text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                  >
                    Siguiente <SkipForward size={12} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  dismissAudio();
                }}
                className="text-[10px] font-bold uppercase tracking-wider text-mnac-textSecondary hover:text-mnac-accent"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AmbientAudioIsland;
