import React, { useEffect, useMemo, useRef } from 'react';
import { useAmbientAudio } from '../contexts/AmbientAudioContext';

interface AudioTranscriptProps {
  /** Altura máxima del panel desplazable */
  maxHeightClass?: string;
  className?: string;
}

/**
 * Transcripción sincronizada frase a frase.
 * Estima la frase activa ponderando la longitud de cada frase sobre la duración real del audio.
 * Útil en salas silenciosas y para visitantes con discapacidad auditiva (WCAG 1.2.1).
 */
const AudioTranscript: React.FC<AudioTranscriptProps> = ({
  maxHeightClass = 'max-h-40',
  className = ''
}) => {
  const { script, currentTime, duration, seekToPercent, isPlaying } = useAmbientAudio();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  const sentences = useMemo(() => {
    if (!script) return [] as { text: string; start: number; end: number }[];
    const parts = script
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const totalChars = parts.reduce((acc, p) => acc + p.length, 0) || 1;
    let cursor = 0;
    return parts.map((text) => {
      const start = cursor / totalChars;
      cursor += text.length;
      return { text, start, end: cursor / totalChars };
    });
  }, [script]);

  const ratio = duration > 0 ? currentTime / duration : 0;
  const activeIndex = useMemo(() => {
    if (sentences.length === 0) return -1;
    const idx = sentences.findIndex((s) => ratio >= s.start && ratio < s.end);
    return idx === -1 ? (ratio >= 1 ? sentences.length - 1 : 0) : idx;
  }, [sentences, ratio]);

  useEffect(() => {
    const container = containerRef.current;
    const active = activeRef.current;
    if (!container || !active || !isPlaying) return;
    const targetTop = active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: document.body.classList.contains('reduce-motion') ? 'auto' : 'smooth'
    });
  }, [activeIndex, isPlaying]);

  if (sentences.length === 0) return null;

  return (
    <div className={className}>
      <span className="block text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary mb-1.5">
        Transcripción
      </span>
      <div
        ref={containerRef}
        role="region"
        aria-label="Transcripción de la audioguía"
        className={`${maxHeightClass} overflow-y-auto no-scrollbar rounded-xl bg-black/35 border border-white/10 px-3 py-2.5 space-y-1.5 [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_86%,transparent)]`}
      >
        {sentences.map((s, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={idx}
              ref={isActive ? activeRef : undefined}
              type="button"
              aria-current={isActive ? 'true' : undefined}
              onClick={() => seekToPercent(s.start * 100)}
              className={`block w-full text-left text-[13px] leading-relaxed rounded-md px-1 -mx-1 transition-colors duration-200 ${
                isActive
                  ? 'text-white font-medium'
                  : idx < activeIndex
                  ? 'text-mnac-textSecondary/60 hover:text-mnac-textSecondary'
                  : 'text-mnac-textSecondary hover:text-white'
              }`}
            >
              {s.text}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AudioTranscript;
