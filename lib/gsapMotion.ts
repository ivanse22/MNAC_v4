import React, { useEffect } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(Flip, CustomEase, ScrollTrigger);

// Curvas personalizadas inspiradas en iOS / Dynamic Island y editorial de museo
CustomEase.create('mnacIslandOut', 'M0,0 C0.22,1 0.36,1 1,1');
CustomEase.create('mnacFluidSpring', 'M0,0 C0.18,0.89 0.32,1.12 1,1');
CustomEase.create('mnacSharedFlight', 'M0,0 C0.19,1 0.22,1 1,1');

export { gsap, Flip, ScrollTrigger };

export function prefersReducedMotion(): boolean {
  if (typeof document !== 'undefined' && document.body?.classList.contains('reduce-motion')) {
    return true;
  }
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// --- SHARED-ELEMENT ARTWORK TRANSITION STORE (#2) ---
interface SharedArtworkOrigin {
  artworkId: string;
  imageUrl: string;
  rect: { left: number; top: number; width: number; height: number };
  borderRadius: string;
  timestamp: number;
}

let pendingArtworkOrigin: SharedArtworkOrigin | null = null;

/**
 * Captura las coordenadas exactas en viewport de la tarjeta de obra clicada
 * antes de que el router desmonte la vista origen.
 */
export function captureSharedArtworkOrigin(
  artworkId: string,
  sourceEl: HTMLElement | null,
  imageUrl: string
) {
  if (!sourceEl || prefersReducedMotion()) {
    pendingArtworkOrigin = null;
    return;
  }
  const r = sourceEl.getBoundingClientRect();
  if (r.width < 20 || r.height < 20) return;
  const computedRadius = window.getComputedStyle(sourceEl).borderRadius || '16px';
  pendingArtworkOrigin = {
    artworkId,
    imageUrl,
    rect: { left: r.left, top: r.top, width: r.width, height: r.height },
    borderRadius: computedRadius,
    timestamp: performance.now()
  };
}

/**
 * Ejecuta el vuelo continuo desde la miniatura capturada hasta el lienzo principal
 * en ArtworkDetail sin deformación de aspect-ratio ni recortes por overflow.
 */
export function runSharedArtworkFlight(
  artworkId: string,
  targetEl: HTMLElement | null
): (() => void) | undefined {
  if (!targetEl || !pendingArtworkOrigin || prefersReducedMotion()) {
    pendingArtworkOrigin = null;
    return undefined;
  }

  const origin = pendingArtworkOrigin;
  pendingArtworkOrigin = null;

  if (origin.artworkId !== artworkId || performance.now() - origin.timestamp > 900) {
    return undefined;
  }

  const dest = targetEl.getBoundingClientRect();
  if (dest.width < 20 || dest.height < 20) return undefined;

  // Ocultar destino mientras la capa compartida aterriza en su coordenada exacta
  gsap.set(targetEl, { opacity: 0 });

  const ghost = document.createElement('div');
  ghost.style.position = 'fixed';
  ghost.style.left = `${origin.rect.left}px`;
  ghost.style.top = `${origin.rect.top}px`;
  ghost.style.width = `${origin.rect.width}px`;
  ghost.style.height = `${origin.rect.height}px`;
  ghost.style.borderRadius = origin.borderRadius;
  ghost.style.overflow = 'hidden';
  ghost.style.zIndex = '95';
  ghost.style.pointerEvents = 'none';
  ghost.style.backgroundColor = '#262626';
  ghost.style.border = '1px solid rgba(255,255,255,0.14)';
  ghost.style.boxShadow = '0 28px 70px rgba(0,0,0,0.65)';
  ghost.style.willChange = 'left, top, width, height, border-radius, opacity';

  const img = document.createElement('img');
  img.src = origin.imageUrl;
  img.alt = '';
  img.style.width = '100%';
  img.style.height = '100%';
  img.style.objectFit = 'cover';
  img.style.display = 'block';
  ghost.appendChild(img);
  document.body.appendChild(ghost);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    gsap.killTweensOf(ghost);
    ghost.remove();
    gsap.set(targetEl, { clearProps: 'opacity' });
  };

  gsap.to(ghost, {
    left: dest.left,
    top: dest.top,
    width: dest.width,
    height: dest.height,
    borderRadius: '16px',
    duration: 0.56,
    ease: 'mnacSharedFlight',
    onComplete: () => {
      gsap.set(targetEl, { clearProps: 'opacity' });
      gsap.to(ghost, {
        opacity: 0,
        duration: 0.14,
        ease: 'power1.out',
        onComplete: cleanup
      });
    }
  });

  return cleanup;
}

/**
 * Compresión física al presionar (pointerdown) y rebote elástico al soltar (pointerup).
 */
export function pressSquash(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return;
  gsap.killTweensOf(el, 'scaleX,scaleY,scale');
  gsap.to(el, {
    scaleX: 1.05,
    scaleY: 0.92,
    duration: 0.11,
    ease: 'power2.out',
    overwrite: 'auto'
  });
}

export function releaseRebound(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return;
  gsap.killTweensOf(el, 'scaleX,scaleY,scale');
  gsap.to(el, {
    scaleX: 1,
    scaleY: 1,
    duration: 0.55,
    ease: 'elastic.out(1.15, 0.45)',
    overwrite: 'auto'
  });
}

/**
 * Explosión elástica para iconos de guardado (Bookmark) y acciones de confirmación.
 */
export function triggerBookmarkBurst(el: HTMLElement | SVGElement | null) {
  if (!el || prefersReducedMotion()) return;
  gsap.killTweensOf(el);
  gsap.fromTo(
    el,
    { scale: 0.65, rotation: -14 },
    {
      scale: 1,
      rotation: 0,
      duration: 0.65,
      ease: 'elastic.out(1.25, 0.4)'
    }
  );
}

/**
 * Vuelo parabólico de miniatura hacia la bandeja flotante de Obras Guardadas (#3).
 */
export function flyThumbnailToSavedTray(imageUrl: string, sourceEl: HTMLElement | null) {
  if (!sourceEl || prefersReducedMotion() || typeof document === 'undefined') return;

  // Esperar un frame por si la bandeja acaba de montarse al pasar de 1 -> 2 guardadas
  requestAnimationFrame(() => {
    const trayStack = document.querySelector('[data-saved-tray-stack]') as HTMLElement | null;
    const trayShell = document.querySelector('[data-saved-tray-shell]') as HTMLElement | null;
    if (!trayStack) return;

    const src = sourceEl.getBoundingClientRect();
    const dst = trayStack.getBoundingClientRect();
    if (dst.width === 0 || dst.height === 0) return;

    const startX = src.left + src.width / 2 - 18;
    const startY = src.top + src.height / 2 - 18;
    const endX = dst.left + dst.width / 2 - 18;
    const endY = dst.top + dst.height / 2 - 18;
    const peakY = Math.min(startY, endY) - 56;

    const token = document.createElement('div');
    token.style.position = 'fixed';
    token.style.left = '0px';
    token.style.top = '0px';
    token.style.width = '36px';
    token.style.height = '36px';
    token.style.borderRadius = '10px';
    token.style.overflow = 'hidden';
    token.style.zIndex = '140';
    token.style.pointerEvents = 'none';
    token.style.border = '1.5px solid rgba(255,255,255,0.7)';
    token.style.boxShadow = '0 12px 28px rgba(0,0,0,0.6)';

    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = '';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'cover';
    token.appendChild(img);
    document.body.appendChild(token);

    gsap.set(token, { x: startX, y: startY, scale: 1, rotation: -8 });

    gsap.to(token, {
      x: endX,
      rotation: 8,
      scale: 0.72,
      duration: 0.56,
      ease: 'power1.inOut'
    });

    gsap
      .timeline({
        onComplete: () => {
          token.remove();
          if (trayShell) {
            gsap.fromTo(
              trayShell,
              { scale: 1.09 },
              { scale: 1, duration: 0.52, ease: 'elastic.out(1.25, 0.42)' }
            );
          }
        }
      })
      .to(token, {
        y: peakY,
        duration: 0.22,
        ease: 'power2.out'
      })
      .to(token, {
        y: endY,
        opacity: 0.85,
        duration: 0.34,
        ease: 'power2.in'
      });
  });
}

/**
 * Hook de atracción magnética sutil a 120fps con gsap.quickTo (solo en punteros finos / desktop).
 */
export function useMagneticHover<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  strength = 0.28
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.38, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.38, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      xTo(dx * strength);
      yTo(dy * strength);
    };

    const onLeave = () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.6,
        ease: 'elastic.out(1.1, 0.45)',
        overwrite: 'auto'
      });
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref, strength]);
}
