import React, { useEffect, useRef, useState } from 'react';
import { Download, CheckCircle2, Loader2, X, WifiOff } from 'lucide-react';
import { Itinerary } from '../types';
import { useAmbientAudio } from '../contexts/AmbientAudioContext';
import { hapticService } from '../services/hapticService';
import {
  downloadTourForOffline,
  getOfflineTour,
  removeOfflineTour,
  isOfflineSupported,
  formatBytes
} from '../services/offlineTourService';

interface OfflineTourButtonProps {
  tour: Itinerary;
  variant?: 'compact' | 'full';
}

type Status = 'idle' | 'downloading' | 'ready' | 'error';

const OfflineTourButton: React.FC<OfflineTourButtonProps> = ({ tour, variant = 'compact' }) => {
  const { selectedVoice } = useAmbientAudio();
  const [status, setStatus] = useState<Status>(() =>
    getOfflineTour(tour.id) ? 'ready' : 'idle'
  );
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [sizeLabel, setSizeLabel] = useState(() => formatBytes(getOfflineTour(tour.id)?.bytes || 0));
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const sync = () => {
      const rec = getOfflineTour(tour.id);
      setStatus((prev) => (prev === 'downloading' ? prev : rec ? 'ready' : 'idle'));
      setSizeLabel(formatBytes(rec?.bytes || 0));
    };
    window.addEventListener('mnac-offline-registry-change', sync);
    return () => {
      window.removeEventListener('mnac-offline-registry-change', sync);
      abortRef.current?.abort();
    };
  }, [tour.id]);

  if (!isOfflineSupported()) return null;

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (status === 'downloading') {
      abortRef.current?.abort();
      setStatus('idle');
      return;
    }

    if (status === 'ready') {
      hapticService.light();
      await removeOfflineTour(tour.id);
      setStatus('idle');
      return;
    }

    hapticService.medium();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('downloading');
    try {
      const rec = await downloadTourForOffline(
        tour,
        selectedVoice,
        (done, total) => setProgress({ done, total }),
        controller.signal
      );
      setSizeLabel(formatBytes(rec.bytes));
      setStatus('ready');
      hapticService.success();
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') {
        setStatus('idle');
      } else {
        setStatus('error');
      }
    }
  };

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  const label =
    status === 'downloading'
      ? `Descargando ${pct}%`
      : status === 'ready'
      ? variant === 'full'
        ? `Disponible sin conexión${sizeLabel ? ` · ${sizeLabel}` : ''}`
        : 'Sin conexión'
      : status === 'error'
      ? 'Reintentar descarga'
      : variant === 'full'
      ? 'Descargar para usar sin conexión'
      : 'Descargar';

  const ariaLabel =
    status === 'ready'
      ? `Recorrido ${tour.title} disponible sin conexión. Pulsa para eliminar la descarga.`
      : status === 'downloading'
      ? `Descargando recorrido ${tour.title}, ${pct} por ciento. Pulsa para cancelar.`
      : `Descargar recorrido ${tour.title} para escucharlo sin conexión`;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      className={`relative overflow-hidden inline-flex items-center gap-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-colors min-h-[34px] ${
        variant === 'full' ? 'px-4 py-2.5 text-xs w-full justify-center' : 'px-3 py-1.5'
      } ${
        status === 'ready'
          ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-300'
          : status === 'error'
          ? 'bg-mnac-accent/12 border-mnac-accent/45 text-mnac-accent'
          : 'bg-white/5 border-white/15 text-mnac-textPrimary hover:border-white/35'
      }`}
    >
      {status === 'downloading' && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-mnac-accent/25 transition-[width] duration-200 ease-out"
          style={{ width: `${pct}%` }}
        />
      )}
      <span className="relative flex items-center gap-1.5">
        {status === 'downloading' ? (
          <>
            <Loader2 size={12} className="animate-spin" />
            <span className="tabular-nums">{label}</span>
            <X size={11} className="opacity-70" />
          </>
        ) : status === 'ready' ? (
          <>
            {variant === 'full' ? <WifiOff size={13} /> : <CheckCircle2 size={12} />}
            {label}
          </>
        ) : (
          <>
            <Download size={12} />
            {label}
          </>
        )}
      </span>
    </button>
  );
};

export default OfflineTourButton;
