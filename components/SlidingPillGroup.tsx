import React, { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { hapticService } from '../services/hapticService';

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false
  });

  const updateIndicator = () => {
    const activeBtn = btnRefs.current[value];
    if (!activeBtn) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true
    });
  };

  useLayoutEffect(() => {
    updateIndicator();
  }, [value, options.length]);

  useEffect(() => {
    const handleResize = () => updateIndicator();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [value]);

  const sizeClasses =
    pillSize === 'sm'
      ? 'px-3.5 py-1.5 text-[11px] font-semibold'
      : 'px-4 py-2 text-[10px] font-bold uppercase tracking-widest';

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 ${className}`}
    >
      {/* Cápsula compartida deslizante */}
      <div
        aria-hidden="true"
        style={{
          transform: `translate3d(${indicator.left}px, 0, 0)`,
          width: `${indicator.width}px`,
          opacity: indicator.ready ? 1 : 0,
          transition: indicator.ready
            ? 'transform 220ms var(--ease-out), width 220ms var(--ease-out), opacity 150ms var(--ease-out)'
            : 'none'
        }}
        className={`absolute top-0 bottom-1 left-0 rounded-full pointer-events-none ${activeBgClassName}`}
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
            onClick={() => {
              hapticService.light();
              onChange(opt.id);
              btnRefs.current[opt.id]?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'nearest'
              });
            }}
            className={`relative z-10 shrink-0 rounded-full border transition-[color,transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 ${sizeClasses} ${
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
