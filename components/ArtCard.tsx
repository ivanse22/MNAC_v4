import React, { useRef, useEffect } from 'react';
import { ArtWork } from '../types';
import { Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import OptimizedImage from './OptimizedImage';
import { hapticService } from '../services/hapticService';
import {
  gsap,
  prefersReducedMotion,
  pressSquash,
  releaseRebound,
  triggerBookmarkBurst,
  captureSharedArtworkOrigin,
  flyThumbnailToSavedTray
} from '../lib/gsapMotion';

interface ArtCardProps {
  artwork: ArtWork;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

const ArtCard: React.FC<ArtCardProps> = ({ artwork, isSaved, onToggleSave }) => {
  const cardFrameRef = useRef<HTMLAnchorElement | null>(null);
  const imgMotionRef = useRef<HTMLDivElement | null>(null);
  const bookmarkIconRef = useRef<SVGSVGElement | null>(null);
  const rippleRef = useRef<HTMLSpanElement | null>(null);

  // Parallax magnético sutil de obra con gsap.quickTo en punteros finos
  useEffect(() => {
    const frame = cardFrameRef.current;
    const imgWrap = imgMotionRef.current;
    if (!frame || !imgWrap || prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const xTo = gsap.quickTo(imgWrap, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(imgWrap, 'y', { duration: 0.45, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      const rect = frame.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      xTo(-nx * 10);
      yTo(-ny * 10);
    };

    const onEnter = () => {
      gsap.to(imgWrap, { scale: 1.055, duration: 0.55, ease: 'power3.out', overwrite: 'auto' });
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
      gsap.to(imgWrap, { scale: 1, duration: 0.65, ease: 'power3.out', overwrite: 'auto' });
    };

    frame.addEventListener('pointerenter', onEnter);
    frame.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerleave', onLeave);
    return () => {
      frame.removeEventListener('pointerenter', onEnter);
      frame.removeEventListener('pointermove', onMove);
      frame.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const handleSaveClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    hapticService.medium();

    if (!isSaved && !prefersReducedMotion()) {
      triggerBookmarkBurst(bookmarkIconRef.current);
      flyThumbnailToSavedTray(artwork.imageUrl, cardFrameRef.current);
      if (rippleRef.current) {
        gsap.fromTo(
          rippleRef.current,
          { scale: 0.5, opacity: 0.85 },
          { scale: 2.1, opacity: 0, duration: 0.52, ease: 'power2.out' }
        );
      }
    }
    onToggleSave?.();
  };

  return (
    <div className="group flex flex-col h-full relative mb-8">
      {/* Contenedor de Obra con Parallax GSAP y Squash Táctil */}
      <Link
        ref={cardFrameRef}
        to={`/artwork/${artwork.id}`}
        onClick={() => {
          captureSharedArtworkOrigin(artwork.id, cardFrameRef.current, artwork.imageUrl);
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          pressSquash(e.currentTarget);
        }}
        onPointerUp={(e) => releaseRebound(e.currentTarget)}
        onPointerLeave={(e) => releaseRebound(e.currentTarget)}
        className="block relative w-full aspect-[3/4] overflow-hidden bg-mnac-surface rounded-2xl border border-white/10 mb-3.5 will-change-transform"
      >
        <div ref={imgMotionRef} className="w-full h-full will-change-transform">
          <OptimizedImage
            src={artwork.imageUrl}
            alt={artwork.title}
            aspectRatio="h-full w-full"
            className="opacity-90 group-hover:opacity-100 transition-opacity duration-300"
          />
        </div>

        {/* Botón Guardar con Onda y Explosión Elástica GSAP */}
        <button
          onClick={handleSaveClick}
          onPointerDown={(e) => {
            e.stopPropagation();
            pressSquash(e.currentTarget);
          }}
          onPointerUp={(e) => releaseRebound(e.currentTarget)}
          onPointerLeave={(e) => releaseRebound(e.currentTarget)}
          aria-label={isSaved ? 'Quitar de guardados' : 'Guardar obra'}
          className={`absolute top-3 right-3 z-20 w-11 h-11 flex items-center justify-center rounded-full transition-colors duration-200 ${
            isSaved
              ? 'bg-mnac-accent text-white shadow-[0_4px_14px_rgba(241,74,50,0.45)]'
              : 'bg-black/55 backdrop-blur-md text-white hover:bg-white hover:text-black'
          }`}
        >
          <span
            ref={rippleRef}
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-mnac-accent opacity-0 pointer-events-none"
          />
          <Bookmark
            ref={bookmarkIconRef}
            size={16}
            fill={isSaved ? 'currentColor' : 'none'}
          />
        </button>
      </Link>

      {/* Pie Editorial */}
      <div className="flex flex-col border-t border-mnac-divider pt-4">
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-mnac-accent">
            {artwork.period}
          </span>
          <span className="text-[10px] font-mono text-mnac-textSecondary tabular-nums">
            {artwork.year}
          </span>
        </div>

        <Link
          to={`/artwork/${artwork.id}`}
          onClick={() => {
            captureSharedArtworkOrigin(artwork.id, cardFrameRef.current, artwork.imageUrl);
          }}
          className="group/title block"
        >
          <h3 className="font-serif italic text-2xl leading-none text-white group-hover/title:text-mnac-textSecondary transition-colors duration-200 mb-1 tracking-tight">
            {artwork.title}
          </h3>
        </Link>

        <p className="text-xs text-mnac-textSecondary uppercase tracking-wide font-medium">
          {artwork.artist}
        </p>
      </div>
    </div>
  );
};

export default ArtCard;
