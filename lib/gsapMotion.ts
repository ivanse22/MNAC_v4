import React, { useEffect } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(Flip, CustomEase);

// Curvas personalizadas inspiradas en iOS / Dynamic Island
CustomEase.create('mnacIslandOut', 'M0,0 C0.22,1 0.36,1 1,1');
CustomEase.create('mnacFluidSpring', 'M0,0 C0.18,0.89 0.32,1.12 1,1');

export { gsap, Flip };

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
