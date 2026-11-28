import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import OptimizedImage from './OptimizedImage';
import { hapticService } from '../services/hapticService';

interface ArtworkDeepZoomProps {
  src: string;
  alt: string;
  badgeText?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

const ArtworkDeepZoom: React.FC<ArtworkDeepZoomProps> = ({ src, alt, badgeText }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Estado ligero solo para mostrar controles UI cuando está ampliado
  const [displayScale, setDisplayScale] = useState(1);

  // Valores mutables para fase TRACK 1:1 sin re-renders por frame
  const transformRef = useRef({ scale: 1, x: 0, y: 0 });
  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    initialDist: number;
    initialScale: number;
    lastTapTime: number;
    lastTapX: number;
    lastTapY: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    initialDist: 1,
    initialScale: 1,
    lastTapTime: 0,
    lastTapX: 0,
    lastTapY: 0
  });

  // Resetear zoom al cambiar de obra
  useEffect(() => {
    transformRef.current = { scale: 1, x: 0, y: 0 };
    setDisplayScale(1);
    if (contentRef.current) {
      contentRef.current.style.transition = 'none';
      contentRef.current.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
    }
  }, [src]);

  const applyTransform = useCallback((scale: number, x: number, y: number, animated: boolean) => {
    const el = contentRef.current;
    if (!el) return;
    el.style.transition = animated ? 'transform 260ms var(--ease-out)' : 'none';
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }, []);

  const clampPan = useCallback((scale: number, x: number, y: number, rubberBand: boolean) => {
    const container = containerRef.current;
    if (!container || scale <= 1) {
      return { x: rubberBand ? x * 0.15 : 0, y: rubberBand ? y * 0.15 : 0 };
    }
    const rect = container.getBoundingClientRect();
    const maxX = ((scale - 1) * rect.width) / 2;
    const maxY = ((scale - 1) * rect.height) / 2;

    const boundAxis = (val: number, max: number) => {
      if (val > max) return rubberBand ? max + (val - max) * 0.2 : max;
      if (val < -max) return rubberBand ? -max + (val + max) * 0.2 : -max;
      return val;
    };

    return {
      x: boundAxis(x, maxX),
      y: boundAxis(y, maxY)
    };
  }, []);

  const zoomToPoint = useCallback(
    (targetScale: number, clientX?: number, clientY?: number) => {
      const container = containerRef.current;
      const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, targetScale));

      if (!container || clampedScale === 1) {
        transformRef.current = { scale: 1, x: 0, y: 0 };
        setDisplayScale(1);
        applyTransform(1, 0, 0, true);
        return;
      }

      let nextX = transformRef.current.x;
      let nextY = transformRef.current.y;

      if (clientX !== undefined && clientY !== undefined) {
        const rect = container.getBoundingClientRect();
        const offsetX = clientX - (rect.left + rect.width / 2);
        const offsetY = clientY - (rect.top + rect.height / 2);
        const ratio = clampedScale / transformRef.current.scale;
        nextX = (transformRef.current.x - offsetX) * ratio + offsetX * 0.25;
        nextY = (transformRef.current.y - offsetY) * ratio + offsetY * 0.25;
      }

      const bounded = clampPan(clampedScale, nextX, nextY, false);
      transformRef.current = { scale: clampedScale, x: bounded.x, y: bounded.y };
      setDisplayScale(Number(clampedScale.toFixed(1)));
      applyTransform(clampedScale, bounded.x, bounded.y, true);
    },
    [applyTransform, clampPan]
  );

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;

    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      gestureRef.current.mode = 'pinch';
      gestureRef.current.initialDist = Math.hypot(dx, dy) || 1;
      gestureRef.current.initialScale = transformRef.current.scale;
      return;
    }

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const now = performance.now();
      const dt = now - gestureRef.current.lastTapTime;
      const tapDist = Math.hypot(
        touch.clientX - gestureRef.current.lastTapX,
        touch.clientY - gestureRef.current.lastTapY
      );

      // Doble toque: alternar 1x <-> 2.5x centrado donde se tocó
      if (dt < 280 && tapDist < 32) {
        e.preventDefault();
        hapticService.light();
        gestureRef.current.lastTapTime = 0;
        const nextScale = transformRef.current.scale > 1.15 ? 1 : 2.5;
        zoomToPoint(nextScale, touch.clientX, touch.clientY);
        return;
      }

      gestureRef.current.lastTapTime = now;
      gestureRef.current.lastTapX = touch.clientX;
      gestureRef.current.lastTapY = touch.clientY;

      if (transformRef.current.scale > 1.02) {
        gestureRef.current.mode = 'pan';
        gestureRef.current.startX = touch.clientX;
        gestureRef.current.startY = touch.clientY;
        gestureRef.current.originX = transformRef.current.x;
        gestureRef.current.originY = transformRef.current.y;
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (gestureRef.current.mode === 'pinch' && e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy) || 1;
      const rawScale = gestureRef.current.initialScale * (dist / gestureRef.current.initialDist);

      // Rubber-banding suave fuera de [1, 4]
      let trackedScale = rawScale;
      if (rawScale < MIN_SCALE) trackedScale = MIN_SCALE - (MIN_SCALE - rawScale) * 0.25;
      if (rawScale > MAX_SCALE) trackedScale = MAX_SCALE + (rawScale - MAX_SCALE) * 0.2;

      const bounded = clampPan(
        Math.max(1, trackedScale),
        transformRef.current.x,
        transformRef.current.y,
        true
      );
      transformRef.current = { scale: trackedScale, x: bounded.x, y: bounded.y };
      applyTransform(trackedScale, bounded.x, bounded.y, false);
      return;
    }

    if (gestureRef.current.mode === 'pan' && e.touches.length === 1) {
      e.preventDefault();
      const touch = e.touches[0];
      const rawX = gestureRef.current.originX + (touch.clientX - gestureRef.current.startX);
      const rawY = gestureRef.current.originY + (touch.clientY - gestureRef.current.startY);
      const bounded = clampPan(transformRef.current.scale, rawX, rawY, true);
      transformRef.current.x = bounded.x;
      transformRef.current.y = bounded.y;
      applyTransform(transformRef.current.scale, bounded.x, bounded.y, false);
    }
  };

  const handleTouchEnd = () => {
    if (gestureRef.current.mode === 'none') return;
    gestureRef.current.mode = 'none';

    const settledScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, transformRef.current.scale));
    const finalScale = settledScale < 1.06 ? 1 : settledScale;
    const settledPan = clampPan(finalScale, transformRef.current.x, transformRef.current.y, false);

    transformRef.current = { scale: finalScale, x: settledPan.x, y: settledPan.y };
    setDisplayScale(Number(finalScale.toFixed(1)));
    applyTransform(finalScale, settledPan.x, settledPan.y, true);
  };

  // Soporte ratón / doble clic en desktop
  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const nextScale = transformRef.current.scale > 1.15 ? 1 : 2.5;
    zoomToPoint(nextScale, e.clientX, e.clientY);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (transformRef.current.scale <= 1.02 || (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    gestureRef.current.mode = 'pan';
    gestureRef.current.startX = e.clientX;
    gestureRef.current.startY = e.clientY;
    gestureRef.current.originX = transformRef.current.x;
    gestureRef.current.originY = transformRef.current.y;

    const onMove = (ev: MouseEvent) => {
      if (gestureRef.current.mode !== 'pan') return;
      const rawX = gestureRef.current.originX + (ev.clientX - gestureRef.current.startX);
      const rawY = gestureRef.current.originY + (ev.clientY - gestureRef.current.startY);
      const bounded = clampPan(transformRef.current.scale, rawX, rawY, true);
      transformRef.current.x = bounded.x;
      transformRef.current.y = bounded.y;
      applyTransform(transformRef.current.scale, bounded.x, bounded.y, false);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      handleTouchEnd();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const isZoomed = displayScale > 1.05;

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      style={{ touchAction: isZoomed ? 'none' : 'pan-y pinch-zoom' }}
      className={`relative overflow-hidden bg-mnac-surface shadow-2xl rounded-2xl border border-white/10 select-none ${
        isZoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
      }`}
    >
      <div ref={contentRef} className="will-change-transform origin-center">
        <OptimizedImage
          src={src}
          alt={alt}
          priority={true}
          aspectRatio="aspect-[4/5] sm:aspect-auto"
          className="max-h-[65vh] lg:max-h-[78vh] w-full mx-auto pointer-events-none"
        />
      </div>

      {/* Controles flotantes de Lupa & Periodo */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
        {badgeText ? (
          <span
            className={`px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[10px] font-bold uppercase tracking-widest text-white transition-opacity duration-150 ${
              isZoomed ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {badgeText}
          </span>
        ) : (
          <span />
        )}

        <div className="pointer-events-auto flex items-center gap-1.5 bg-black/70 backdrop-blur-md border border-white/15 rounded-full p-1">
          {isZoomed ? (
            <>
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  zoomToPoint(Math.max(1, transformRef.current.scale - 0.75));
                }}
                aria-label="Alejar obra"
                className="w-7 h-7 rounded-full flex items-center justify-center text-white/80 hover:text-white active:scale-90 transition-transform"
              >
                <ZoomOut size={14} />
              </button>
              <span className="px-1.5 text-[10px] font-mono font-bold text-white tabular-nums">
                {displayScale.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  zoomToPoint(Math.min(MAX_SCALE, transformRef.current.scale + 0.75));
                }}
                aria-label="Acercar más"
                className="w-7 h-7 rounded-full flex items-center justify-center text-white/80 hover:text-white active:scale-90 transition-transform"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  zoomToPoint(1);
                }}
                aria-label="Restablecer zoom"
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-mnac-accent hover:text-white active:scale-90 transition-transform"
              >
                <RotateCcw size={13} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                hapticService.light();
                zoomToPoint(2.2);
              }}
              aria-label="Explorar detalles con lupa"
              className="px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/90 hover:text-white active:scale-95 transition-transform"
            >
              <ZoomIn size={13} className="text-mnac-accent" />
              <span>Detalle</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArtworkDeepZoom;
