import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Share2,
  Palette,
  PlusCircle,
  Headphones,
  MapPin,
  Check,
  Pause,
  Loader2,
  Sparkles,
  BookOpen,
  ArrowRight,
  ChevronDown,
  Navigation,
  FileText
} from 'lucide-react';
import { UserRole } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_CURATORIAL_SHEETS } from '../data/artworkMetadata';
import { ARTWORK_LOCATIONS } from '../data/museumMap';
import Footer from '../components/Footer';
import { useAmbientAudio } from '../contexts/AmbientAudioContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import OptimizedImage from '../components/OptimizedImage';
import ArtworkDeepZoom from '../components/ArtworkDeepZoom';
import AudioTranscript from '../components/AudioTranscript';
import { hapticService } from '../services/hapticService';
import {
  gsap,
  prefersReducedMotion,
  captureSharedArtworkOrigin,
  runSharedArtworkFlight,
  pressSquash,
  releaseRebound
} from '../lib/gsapMotion';

interface ArtworkDetailProps {
  userRole: UserRole;
  easyReading: boolean;
  savedArtIds: string[];
  onToggleSave: (id: string) => void;
  onVisit?: (id: string) => void;
}

const ArtworkDetail: React.FC<ArtworkDetailProps> = ({
  userRole,
  easyReading,
  savedArtIds,
  onToggleSave,
  onVisit
}) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const ambientAudio = useAmbientAudio();
  const { easyReading: globalEasyReading, setEasyReading } = useAccessibility();

  const useSimpleText = globalEasyReading || easyReading;
  const [copiedShare, setCopiedShare] = useState(false);
  const heroFrameRef = useRef<HTMLDivElement | null>(null);
  const detailColumnRef = useRef<HTMLDivElement | null>(null);

  const artwork = ARTWORKS_DATA.find((a) => a.id === id);
  const isSaved = artwork ? savedArtIds.includes(artwork.id) : false;
  const isThisArtworkActive = Boolean(artwork && ambientAudio.activeArtwork?.id === artwork.id);
  const isAudioPlaying = isThisArtworkActive && ambientAudio.isPlaying;
  const isGeneratingAudio = isThisArtworkActive && ambientAudio.isLoadingAudio;

  // Vuelo continuo de elemento compartido (#2) + cascada tipográfica GSAP
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });

    let cleanupFlight: (() => void) | undefined;
    if (artwork && heroFrameRef.current) {
      cleanupFlight = runSharedArtworkFlight(artwork.id, heroFrameRef.current);
      if (!cleanupFlight && !prefersReducedMotion()) {
        gsap.fromTo(
          heroFrameRef.current,
          { scale: 0.96, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.48, ease: 'power3.out' }
        );
      }
    }

    if (detailColumnRef.current && !prefersReducedMotion()) {
      const items = detailColumnRef.current.children;
      gsap.fromTo(
        items,
        { y: 18, opacity: 0, filter: 'blur(4px)' },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.46,
          stagger: 0.045,
          delay: 0.08,
          ease: 'power3.out'
        }
      );
    }

    return () => {
      cleanupFlight?.();
    };
  }, [id]);

  useEffect(() => {
    if (id && onVisit) {
      onVisit(id);
    }
  }, [id]);

  if (!artwork) {
    return (
      <div className="bg-mnac-bg min-h-screen text-mnac-textPrimary flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-serif italic text-3xl text-white mb-3">Obra no encontrada</h1>
        <p className="text-sm text-mnac-textSecondary mb-6">
          La pieza solicitada no está disponible en este momento.
        </p>
        <Link
          to="/collection"
          className="px-6 py-3 rounded-full bg-mnac-accent text-white text-xs font-bold uppercase tracking-widest active:scale-95 transition-transform"
        >
          Volver a la Colección
        </Link>
      </div>
    );
  }

  const activeDescription =
    userRole === 'teacher'
      ? artwork.teacherDescription
      : useSimpleText
      ? artwork.simpleDescription
      : artwork.description;

  const curatorialSheet = ARTWORK_CURATORIAL_SHEETS[artwork.id];
  const location = ARTWORK_LOCATIONS[artwork.id];

  const relatedArtworks = ARTWORKS_DATA.filter(
    (a) =>
      a.id !== artwork.id &&
      (a.period === artwork.period || a.tags.some((t) => artwork.tags.includes(t)))
  ).slice(0, 5);

  const handlePrimaryAction = async () => {
    hapticService.light();
    if (userRole === 'teacher') {
      onToggleSave(artwork.id);
      return;
    }
    await ambientAudio.playSingleArtwork(artwork, userRole);
  };

  const handleShare = async () => {
    hapticService.light();
    const shareData = {
      title: `${artwork.title} — MNAC`,
      text: `Descubre "${artwork.title}" de ${artwork.artist} (${artwork.year}) en el MNAC.`,
      url: window.location.href
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled share
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  return (
    <div className="bg-mnac-bg min-h-screen text-mnac-textPrimary pb-24 md:pb-0">
      {/* Floating Top Controls */}
      <div className="fixed top-20 md:top-24 left-0 w-full px-5 sm:px-6 md:px-12 z-40 pointer-events-none flex justify-between items-center">
        <button
          onClick={() => {
            hapticService.light();
            navigate(-1);
          }}
          aria-label="Volver"
          className="pointer-events-auto bg-black/60 backdrop-blur-md border border-white/15 p-3 rounded-full shadow-lg text-white hover:border-mnac-accent active:scale-95 transition-all"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            onClick={handleShare}
            aria-label="Compartir obra"
            className="bg-black/60 backdrop-blur-md border border-white/15 p-3 rounded-full shadow-lg text-white hover:border-white active:scale-95 transition-all"
          >
            {copiedShare ? <Check size={18} className="text-emerald-400" /> : <Share2 size={18} />}
          </button>
          <button
            onClick={() => {
              hapticService.medium();
              onToggleSave(artwork.id);
            }}
            aria-label="Guardar obra"
            className={`p-3 rounded-full backdrop-blur-md shadow-lg border active:scale-90 transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              isSaved
                ? 'bg-mnac-accent border-mnac-accent text-white'
                : 'bg-black/60 border-white/15 text-white hover:border-white'
            }`}
          >
            <Bookmark
              key={isSaved ? 'top-saved' : 'top-unsaved'}
              size={18}
              fill={isSaved ? 'currentColor' : 'none'}
              className={isSaved ? 'animate-bookmark-pop' : ''}
            />
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="pt-28 md:pt-32 pb-10 px-5 sm:px-6 md:px-12 max-w-[1920px] mx-auto">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 items-start">
          
          {/* IMAGE COLUMN WITH SHARED-ELEMENT DESTINATION, DEEP-ZOOM LOUPE & X-RAY HOTSPOTS */}
          <div ref={heroFrameRef} className="w-full lg:w-1/2 will-change-transform">
            <ArtworkDeepZoom
              artworkId={artwork.id}
              src={artwork.imageUrl}
              alt={artwork.title}
              badgeText={`${artwork.period} · ${artwork.year}`}
            />
          </div>

          {/* TEXT & CONTROLS COLUMN WITH GSAP STAGGER */}
          <div ref={detailColumnRef} className="w-full lg:w-1/2 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-mnac-accent text-[10px] font-bold uppercase tracking-[0.25em] flex items-center gap-1.5">
                <Palette size={12} /> {artwork.period}
              </span>
              <span className="text-white/20">·</span>
              <span className="text-mnac-textSecondary text-xs font-mono font-semibold">{artwork.year}</span>
            </div>

            <h1 className="font-serif italic text-4xl sm:text-5xl md:text-7xl text-white mb-4 leading-[1.08] tracking-tight">
              {artwork.title}
            </h1>

            <p className="text-lg sm:text-xl font-sans font-normal text-mnac-secondary mb-6">
              {artwork.artist}
            </p>

            {/* Quick Reading Mode Toggle with Sliding Pill (Visitor) — Synced Globally */}
            {userRole !== 'teacher' && (
              <div
                role="group"
                aria-label="Modo de lectura"
                data-segmented-pill="true"
                className="relative inline-grid grid-cols-2 self-start p-1 rounded-full bg-mnac-surface border border-white/10 mb-5"
              >
                <div
                  aria-hidden="true"
                  className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-mnac-accent transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-events-none"
                  style={{
                    transform: !useSimpleText ? 'translateX(0%)' : 'translateX(100%)'
                  }}
                />
                <button
                  type="button"
                  aria-pressed={!useSimpleText}
                  data-pill-active={!useSimpleText ? 'true' : undefined}
                  onClick={() => {
                    hapticService.light();
                    setEasyReading(false);
                  }}
                  className={`relative z-10 min-h-[40px] px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors duration-150 text-center flex items-center justify-center ${
                    !useSimpleText ? 'text-white' : 'text-mnac-textSecondary hover:text-white'
                  }`}
                >
                  Curatorial
                </button>
                <button
                  type="button"
                  aria-pressed={useSimpleText}
                  data-pill-active={useSimpleText ? 'true' : undefined}
                  onClick={() => {
                    hapticService.light();
                    setEasyReading(true);
                  }}
                  className={`relative z-10 min-h-[40px] px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                    useSimpleText ? 'text-white' : 'text-mnac-textSecondary hover:text-white'
                  }`}
                >
                  <BookOpen size={12} /> Lectura Fácil
                </button>
              </div>
            )}

            <p
              key={useSimpleText ? 'simple' : 'curatorial'}
              data-easy-prose
              className="text-mnac-textPrimary/90 leading-relaxed mb-6 text-base sm:text-lg font-light max-w-2xl animate-crossfade"
            >
              {activeDescription}
            </p>

            {/* Active Audio Indicator with Organic Voice Waveform */}
            {isAudioPlaying && (
              <div className="mb-6 p-3.5 rounded-2xl bg-mnac-accent/15 border border-mnac-accent/35 flex items-center justify-between animate-crossfade">
                <div className="flex items-center gap-3">
                  <div className="flex items-end gap-[2.5px] h-3.5 px-1" aria-hidden="true">
                    <span className="w-[3px] h-full rounded-full bg-mnac-accent mnac-eq-bar-1" />
                    <span className="w-[3px] h-full rounded-full bg-mnac-accent mnac-eq-bar-2" />
                    <span className="w-[3px] h-full rounded-full bg-mnac-accent mnac-eq-bar-3" />
                  </div>
                  <span className="text-xs font-semibold text-white">Reproduciendo audioguía neuronal...</span>
                </div>
                <button
                  onClick={handlePrimaryAction}
                  className="text-[10px] font-bold uppercase tracking-widest text-mnac-accent active:scale-95 transition-transform"
                >
                  Pausar
                </button>
              </div>
            )}

            {isThisArtworkActive && !isGeneratingAudio && (
              <AudioTranscript className="mb-6 max-w-2xl" maxHeightClass="max-h-44" />
            )}

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-8">
              {artwork.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] uppercase tracking-widest text-mnac-textSecondary bg-mnac-surface border border-white/10 px-3.5 py-1.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* FICHA MUSEOGRÁFICA OFICIAL */}
            {curatorialSheet && (
              <details
                data-hc-surface
                className="group mb-6 rounded-2xl bg-mnac-surface border border-white/10 open:border-white/20 transition-colors"
              >
                <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer min-h-[52px] px-4 py-3.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <FileText size={16} className="text-mnac-accent shrink-0" />
                    <span className="text-sm font-semibold text-white">Ficha técnica</span>
                    <span className="text-[11px] font-mono text-mnac-textSecondary tabular-nums">
                      Cartela {curatorialSheet.cartelaCode}
                    </span>
                  </span>
                  <ChevronDown
                    size={16}
                    className="text-mnac-textSecondary transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>

                <dl className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 border-t border-white/10 pt-4">
                  {[
                    { label: 'Autoría', value: artwork.artist },
                    { label: 'Datación', value: artwork.year },
                    { label: 'Técnica', value: curatorialSheet.technique },
                    { label: 'Dimensiones', value: curatorialSheet.dimensions },
                    { label: 'Procedencia', value: curatorialSheet.provenance },
                    { label: 'Ingreso', value: curatorialSheet.acquisition },
                    { label: 'Nº de inventario', value: curatorialSheet.inventoryNumber },
                    {
                      label: 'Ubicación',
                      value: location ? `${location.roomCode} · ${location.wing}` : 'Consultar en mostrador'
                    }
                  ].map((row) => (
                    <div key={row.label} className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary mb-0.5">
                        {row.label}
                      </dt>
                      <dd className="text-sm text-white leading-snug">{row.value}</dd>
                    </div>
                  ))}
                </dl>

                {location && (
                  <div className="px-4 pb-4">
                    <Link
                      to={`/visit/map?artwork=${artwork.id}`}
                      onClick={() => hapticService.light()}
                      className="w-full min-h-[46px] flex items-center justify-between gap-3 px-4 rounded-xl bg-black/40 border border-white/10 hover:border-mnac-accent transition-colors"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                        <Navigation size={15} className="text-mnac-accent" />
                        Cómo llegar desde aquí
                      </span>
                      <span className="text-xs font-mono text-mnac-textSecondary tabular-nums">
                        {location.walkTime}
                      </span>
                    </Link>
                  </div>
                )}
              </details>
            )}

            {/* Primary & Secondary Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-white/10">
              <button
                onClick={handlePrimaryAction}
                className="bg-mnac-accent text-white hover:opacity-90 active:scale-95 px-7 py-4 text-xs font-bold uppercase tracking-widest transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-lg flex items-center justify-center gap-3 rounded-full"
              >
                <span className="relative w-4 h-4 flex items-center justify-center">
                  {isGeneratingAudio ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : userRole === 'teacher' ? (
                    <PlusCircle size={16} />
                  ) : (
                    <>
                      <Pause
                        size={16}
                        className={`absolute transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                          isAudioPlaying ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                        }`}
                      />
                      <Headphones
                        size={16}
                        className={`absolute transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                          isAudioPlaying ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
                        }`}
                      />
                    </>
                  )}
                </span>
                {userRole === 'teacher'
                  ? isSaved
                    ? 'Obra en tu Guía'
                    : 'Añadir a Guía'
                  : isAudioPlaying
                  ? 'Pausar Audio'
                  : 'Oír Audioguía'}
              </button>

              <button
                onClick={() => {
                  hapticService.medium();
                  onToggleSave(artwork.id);
                }}
                className={`px-7 py-4 text-xs font-bold uppercase tracking-widest border active:scale-95 transition-all flex items-center justify-center gap-3 rounded-full ${
                  isSaved
                    ? 'bg-transparent border-mnac-accent text-mnac-accent'
                    : 'bg-mnac-surface border-white/15 text-white hover:border-white/30'
                }`}
              >
                <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? 'Guardado' : 'Guardar'}
              </button>
            </div>

            {/* Quick Contextual Links */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Link
                to={`/visit/map?artwork=${artwork.id}`}
                onClick={() => hapticService.light()}
                className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-mnac-surface border border-white/10 text-xs font-semibold text-mnac-textPrimary hover:border-white/25 active:scale-95 transition-all"
              >
                <MapPin size={15} className="text-mnac-accent" /> Ver en Mapa
              </Link>
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  window.dispatchEvent(
                    new CustomEvent('mnac-open-palau-sheet', {
                      detail: { artworkId: artwork.id }
                    })
                  );
                }}
                className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-mnac-surface border border-white/10 text-xs font-semibold text-mnac-textPrimary hover:border-white/25 active:scale-95 transition-all"
              >
                <Sparkles size={15} className="text-mnac-accent" /> Preguntar a Palau
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RELATED ARTWORKS - HORIZONTAL SNAP CAROUSEL */}
      {relatedArtworks.length > 0 && (
        <section className="py-10 border-t border-white/10 max-w-[1920px] mx-auto">
          <div className="px-5 sm:px-6 md:px-12 flex items-center justify-between mb-5">
            <h2 className="font-serif italic text-2xl md:text-3xl text-white tracking-tight">
              Obras Relacionadas
            </h2>
            <Link
              to="/collection"
              onClick={() => hapticService.light()}
              className="text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary hover:text-white flex items-center gap-1"
            >
              Ver todas <ArrowRight size={12} />
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar px-5 sm:px-6 md:px-12 pb-2">
            {relatedArtworks.map((rel) => (
              <Link
                key={rel.id}
                to={`/artwork/${rel.id}`}
                onPointerDown={(e) => pressSquash(e.currentTarget)}
                onPointerUp={(e) => releaseRebound(e.currentTarget)}
                onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                onClick={(e) => {
                  hapticService.light();
                  const imgBox = e.currentTarget.querySelector('[data-rel-img]') as HTMLElement | null;
                  captureSharedArtworkOrigin(rel.id, imgBox || e.currentTarget, rel.imageUrl);
                }}
                className="shrink-0 w-[62vw] sm:w-[40vw] md:w-[250px] snap-start rounded-2xl overflow-hidden bg-mnac-surface border border-white/10 will-change-transform"
              >
                <div data-rel-img className="aspect-[3/4] overflow-hidden relative">
                  <OptimizedImage
                    src={rel.imageUrl}
                    alt={rel.title}
                    aspectRatio="h-full w-full"
                    className="opacity-90"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-white">
                    {rel.period}
                  </span>
                </div>
                <div className="p-3.5">
                  <h4 className="text-sm font-semibold text-white truncate">{rel.title}</h4>
                  <p className="text-[11px] text-mnac-textSecondary truncate mt-0.5">
                    {rel.artist} · {rel.year}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Footer role={userRole} />
    </div>
  );
};

export default ArtworkDetail;
