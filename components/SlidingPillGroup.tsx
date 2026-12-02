import React, { useRef, useLayoutEffect, useEffect } from 'react';
import { hapticService } from '../services/hapticService';
import { gsap, prefersReducedMotion, pressSquash, releaseRebound } from '../lib/gsapMotion';

export interface SlidingPillOption<T extends string> {
  id: T;
  label: React.ReactNode;
}

interface SlidingPillGroupProps<T extends string> {
  options: SlidingPillOption<T>[];
  value: T;
  onChange: (next: T) => void;
  activeBgClassName?: string;
  activeTextClassName?: string;
  className?: string;
  pillSize?: 'sm' | 'md';
}

function SlidingPillGroup<T extends string>({
  options,
  value,
  onChange,
  activeBgClassName = 'bg-mnac-accent shadow-lg',
  activeTextClassName = 'text-white',
  className = '',
  pillSize = 'md'
}: SlidingPillGroupProps<T>) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const initializedRef = useRef(false);
  const prevLeftRef = useRef(0);

  const syncPill = (animate: boolean) => {
    const activeBtn = btnRefs.current[value];
    const pill = pillRef.current;
    if (!activeBtn || !pill) return;

    const targetLeft = activeBtn.offsetLeft;
    const targetWidth = activeBtn.offsetWidth;

    if (!animate || !initializedRef.current || prefersReducedMotion()) {
      gsap.set(pill, { x: targetLeft, width: targetWidth, opacity: 1, scaleY: 1 });
      initializedRef.current = true;
      prevLeftRef.current = targetLeft;
      return;
    }

    const travel = Math.abs(targetLeft - prevLeftRef.current);
    prevLeftRef.current = targetLeft;

    // Estiramiento líquido proporcional a la distancia recorrida (efecto gota de mercurio)
    const midScaleY = Math.max(0.76, 1 - Math.min(0.22, travel / 900));

    gsap.killTweensOf(pill);
    gsap.to(pill, {
      x: targetLeft,
      width: targetWidth,
      opacity: 1,
      duration: 0.46,
      ease: 'mnacFluidSpring'
    });
    gsap.timeline().to(pill, {
      scaleY: midScaleY,
      duration: 0.14,
      ease: 'power2.out'
    }).to(pill, {
      scaleY: 1,
      duration: 0.42,
      ease: 'elastic.out(1.15, 0.48)'
    });
  };

  useLayoutEffect(() => {
    syncPill(true);
  }, [value, options.length]);

  useEffect(() => {
    const handleResize = () => syncPill(false);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [value]);

  const sizeClasses =
    pillSize === 'sm'
      ? 'px-3.5 py-1.5 text-[11px] font-semibold'
      : 'px-4 py-2 text-[10px] font-bold uppercase tracking-widest';

  return (
    <div
      data-segmented-pill="true"
      className={`relative flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 ${className}`}
    >
      {/* Cápsula líquida impulsada por GSAP */}
      <div
        ref={pillRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className={`absolute top-0 bottom-1 left-0 rounded-full pointer-events-none origin-center will-change-transform ${activeBgClassName}`}
      />

      {options.map((opt) => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el;
            }}
            type="button"
            aria-pressed={isActive}
            data-pill-active={isActive ? 'true' : undefined}
            onPointerDown={(e) => pressSquash(e.currentTarget)}
            onPointerUp={(e) => releaseRebound(e.currentTarget)}
            onPointerLeave={(e) => releaseRebound(e.currentTarget)}
            onClick={() => {
              hapticService.light();
              onChange(opt.id);
              btnRefs.current[opt.id]?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'nearest'
              });
            }}
            className={`relative z-10 shrink-0 rounded-full border transition-colors duration-150 ${sizeClasses} ${
              isActive
                ? `${activeTextClassName} border-transparent`
                : 'bg-mnac-surface/75 text-mnac-textSecondary border-white/10 hover:border-white/25 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default SlidingPillGroup;
