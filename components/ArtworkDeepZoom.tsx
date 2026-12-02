import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Sparkles, ChevronLeft, ChevronRight, X } from 'lucide-react';
import OptimizedImage from './OptimizedImage';
import { hapticService } from '../services/hapticService';
import { ARTWORK_HOTSPOTS } from '../data/artworkHotspots';
import { gsap, prefersReducedMotion, pressSquash, releaseRebound } from '../lib/gsapMotion';

interface ArtworkDeepZoomProps {
  artworkId?: string;
  src: string;
  alt: string;
  badgeText?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

const ArtworkDeepZoom: React.FC<ArtworkDeepZoomProps> = ({
  artworkId,
  src,
  alt,
  badgeText
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const hotspotCapsuleRef = useRef<HTMLDivElement | null>(null);

  const [displayScale, setDisplayScale] = useState(1);
  const [xrayActive, setXrayActive] = useState(false);
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(null);

  const hotspots = artworkId ? ARTWORK_HOTSPOTS[artworkId] || [] : [];

  const transformRef = useRef({ scale: 1, x: 0, y: 0 });
  const cameraTweenRef = useRef<gsap.core.Tween | null>(null);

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

  const applyTransformImmediate = useCallback((scale: number, x: number, y: number) => {
    const el = contentRef.current;
    if (!el) return;
    el.style.transition = 'none';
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

  const animateCameraTo = useCallback(
    (targetScale: number, targetX: number, targetY: number, duration = 0.62) => {
      cameraTweenRef.current?.kill();
      const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, targetScale));
      const bounded = clampPan(clampedScale, targetX, targetY, false);

      if (prefersReducedMotion()) {
        transformRef.current = { scale: clampedScale, x: bounded.x, y: bounded.y };
        setDisplayScale(Number(clampedScale.toFixed(1)));
        applyTransformImmediate(clampedScale, bounded.x, bounded.y);
        return;
      }

      const proxy = { ...transformRef.current };
      cameraTweenRef.current = gsap.to(proxy, {
        scale: clampedScale,
        x: bounded.x,
        y: bounded.y,
        duration,
        ease: 'expo.out',
        onUpdate: () => {
          transformRef.current = { scale: proxy.scale, x: proxy.x, y: proxy.y };
          applyTransformImmediate(proxy.scale, proxy.x, proxy.y);
        },
        onComplete: () => {
          setDisplayScale(Number(clampedScale.toFixed(1)));
        }
      });
      setDisplayScale(Number(clampedScale.toFixed(1)));
    },
    [applyTransformImmediate, clampPan]
  );

  // Resetear estado al cambiar de obra
  useEffect(() => {
    cameraTweenRef.current?.kill();
    transformRef.current = { scale: 1, x: 0, y: 0 };
    setDisplayScale(1);
    setXrayActive(false);
    setActiveHotspotIdx(null);
    applyTransformImmediate(1, 0, 0);
  }, [src, artworkId, applyTransformImmediate]);

  // Volar con GSAP hacia un punto caliente (x%, y%) del lienzo
  const focusHotspot = useCallback(
    (idx: number) => {
      const container = containerRef.current;
      const hs = hotspots[idx];
      if (!container || !hs) return;

      hapticService.light();
      setActiveHotspotIdx(idx);

      const rect = container.getBoundingClientRect();
      const targetScale = 2.35;
      const dxFromCenter = ((hs.x - 50) / 100) * rect.width;
      const dyFromCenter = ((hs.y - 50) / 100) * rect.height;

      // Desplazar ligeramente hacia arriba (-24px) para dejar espacio limpio a la cápsula inferior
      const desiredX = -dxFromCenter * targetScale;
      const desiredY = -dyFromCenter * targetScale - 24;

      animateCameraTo(targetScale, desiredX, desiredY, 0.68);

      if (hotspotCapsuleRef.current && !prefersReducedMotion()) {
        gsap.fromTo(
          hotspotCapsuleRef.current,
          { y: 12, scale: 0.96, opacity: 0.6 },
          { y: 0, scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(1.4)' }
        );
      }
    },
    [animateCameraTo, hotspots]
  );

  const toggleXrayMode = () => {
    hapticService.medium();
    if (xrayActive) {
      setXrayActive(false);
      setActiveHotspotIdx(null);
      animateCameraTo(1, 0, 0, 0.52);
    } else {
      setXrayActive(true);
      if (hotspots.length > 0) {
        setTimeout(() => focusHotspot(0), 60);
      }
    }
  };

  // Animación de aparición elástica de las balizas al encender Rayos X
  useEffect(() => {
    if (!xrayActive || !contentRef.current || prefersReducedMotion()) return;
    const pins = contentRef.current.querySelectorAll('[data-hotspot-beacon]');
    if (pins.length > 0) {
      gsap.fromTo(
        pins,
        { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.45, stagger: 0.07, ease: 'back.out(1.8)' }
      );
    }
  }, [xrayActive]);

  const zoomToPoint = useCallback(
    (targetScale: number, clientX?: number, clientY?: number) => {
      const container = containerRef.current;
      const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, targetScale));

      if (!container || clampedScale === 1) {
        setActiveHotspotIdx(null);
        animateCameraTo(1, 0, 0, 0.45);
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

      animateCameraTo(clampedScale, nextX, nextY, 0.45);
    },
    [animateCameraTo]
  );

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-hotspot-ui="true"]')) return;
    cameraTweenRef.current?.kill();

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
      applyTransformImmediate(trackedScale, bounded.x, bounded.y);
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
      applyTransformImmediate(transformRef.current.scale, bounded.x, bounded.y);
    }
  };

  const handleTouchEnd = () => {
    if (gestureRef.current.mode === 'none') return;
    gestureRef.current.mode = 'none';

    const settledScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, transformRef.current.scale));
    const finalScale = settledScale < 1.06 ? 1 : settledScale;
    animateCameraTo(finalScale, transformRef.current.x, transformRef.current.y, 0.36);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-hotspot-ui="true"]')) return;
    const nextScale = transformRef.current.scale > 1.15 ? 1 : 2.5;
    zoomToPoint(nextScale, e.clientX, e.clientY);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      transformRef.current.scale <= 1.02 ||
      (e.target as HTMLElement).closest('button, [data-hotspot-ui="true"]')
    )
      return;
    e.preventDefault();
    cameraTweenRef.current?.kill();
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
      applyTransformImmediate(transformRef.current.scale, bounded.x, bounded.y);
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
  const activeHotspot = activeHotspotIdx !== null ? hotspots[activeHotspotIdx] : null;
  const inverseBeaconScale = 1 / Math.max(1, displayScale * 0.72);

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
      <div ref={contentRef} className="relative will-change-transform origin-center">
        <OptimizedImage
          src={src}
          alt={alt}
          priority={true}
          aspectRatio="aspect-[4/5] sm:aspect-auto"
          className="max-h-[65vh] lg:max-h-[78vh] w-full mx-auto pointer-events-none"
        />

        {/* PUNTOS CALIENTES CURATORIALES ("RAYOS X" SOBRE EL LIENZO) */}
        {xrayActive &&
          hotspots.map((hs, idx) => {
            const isSelected = activeHotspotIdx === idx;
            return (
              <div
                key={idx}
                style={{
                  left: `${hs.x}%`,
                  top: `${hs.y}%`,
                  transform: `translate(-50%, -50%) scale(${inverseBeaconScale})`
                }}
                className="absolute z-20"
              >
                <button
                  type="button"
                  data-hotspot-beacon
                  onClick={(e) => {
                    e.stopPropagation();
                    focusHotspot(idx);
                  }}
                  aria-label={`Secreto ${idx + 1}: ${hs.title}`}
                  className={`relative w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold shadow-xl border transition-colors ${
                    isSelected
                      ? 'bg-mnac-accent text-white border-white ring-4 ring-mnac-accent/35'
                      : 'bg-black/80 backdrop-blur-md text-white border-white/40 hover:border-white'
                  }`}
                >
                  {!isSelected && (
                    <span className="absolute inset-0 rounded-full border border-mnac-accent animate-ping opacity-55 pointer-events-none" />
                  )}
                  <span>{idx + 1}</span>
                </button>
              </div>
            );
          })}
      </div>

      {/* BARRA SUPERIOR FLOTANTE DE MODO RAYOS X (SI HAY SECRETOS DISPONIBLES) */}
      {hotspots.length > 0 && (
        <div className="absolute top-3.5 left-3.5 z-30 pointer-events-auto">
          <button
            type="button"
            onPointerDown={(e) => pressSquash(e.currentTarget)}
            onPointerUp={(e) => releaseRebound(e.currentTarget)}
            onPointerLeave={(e) => releaseRebound(e.currentTarget)}
            onClick={toggleXrayMode}
            className={`px-3.5 py-1.5 rounded-full backdrop-blur-xl border text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 shadow-lg transition-colors will-change-transform ${
              xrayActive
                ? 'bg-mnac-accent text-white border-mnac-accent shadow-[0_6px_20px_rgba(241,74,50,0.45)]'
                : 'bg-black/70 text-white/95 border-white/18 hover:border-white/35'
            }`}
          >
            <Sparkles size={12} className={xrayActive ? 'text-white' : 'text-mnac-gold'} />
            <span>{xrayActive ? 'Salir de Secretos' : `Secretos (${hotspots.length})`}</span>
          </button>
        </div>
      )}

      {/* CÁPSULA TIPO DYNAMIC ISLAND CON EL SECRETO ACTIVO */}
      {xrayActive && activeHotspot && activeHotspotIdx !== null && (
        <div
          ref={hotspotCapsuleRef}
          data-hotspot-ui="true"
          className="absolute bottom-3.5 left-3.5 right-3.5 z-30 bg-[#0e0e0e]/92 backdrop-blur-2xl border border-white/18 rounded-2xl p-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.85)] will-change-transform"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[9px] font-mono font-bold uppercase tracking-[0.2em] text-mnac-accent tabular-nums">
              Secreto 0{activeHotspotIdx + 1} / 0{hotspots.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  focusHotspot((activeHotspotIdx - 1 + hotspots.length) % hotspots.length)
                }
                aria-label="Secreto anterior"
                className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => focusHotspot((activeHotspotIdx + 1) % hotspots.length)}
                aria-label="Siguiente secreto"
                className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <ChevronRight size={13} />
              </button>
              <button
                type="button"
                onClick={toggleXrayMode}
                aria-label="Cerrar modo secretos"
                className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center text-mnac-textSecondary hover:text-white ml-0.5"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <h4 className="font-serif italic text-base sm:text-lg text-white leading-snug">
            {activeHotspot.title}
          </h4>
          <p className="text-xs text-mnac-textPrimary/85 font-light leading-relaxed mt-0.5">
            {activeHotspot.detail}
          </p>
        </div>
      )}

      {/* Controles inferiores de Lupa & Periodo (se ocultan mientras la cápsula de Secreto está activa) */}
      {!activeHotspot && (
        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none z-20">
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
      )}
    </div>
  );
};

export default ArtworkDeepZoom;
