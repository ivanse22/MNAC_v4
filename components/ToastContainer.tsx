import React, { useEffect, useState } from 'react';
import { ToastNotification } from '../types';
import { CheckCircle, Info, Trophy, X, AlertCircle } from 'lucide-react';

interface ToastContainerProps {
  toasts: ToastNotification[];
  onRemove: (id: string) => void;
}

interface RenderedToast extends ToastNotification {
  exiting?: boolean;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  const [rendered, setRendered] = useState<RenderedToast[]>([]);

  useEffect(() => {
    setRendered((prev) => {
      const incomingIds = new Set(toasts.map((t) => t.id));
      const updatedPrev = prev.map((item) =>
        incomingIds.has(item.id) ? item : { ...item, exiting: true }
      );
      const existingIds = new Set(prev.map((p) => p.id));
      const brandNew = toasts.filter((t) => !existingIds.has(t.id));
      return [...updatedPrev, ...brandNew];
    });
  }, [toasts]);

  useEffect(() => {
    const exitingItems = rendered.filter((r) => r.exiting);
    if (exitingItems.length === 0) return;
    const timer = window.setTimeout(() => {
      setRendered((prev) => prev.filter((item) => !item.exiting));
    }, 190);
    return () => window.clearTimeout(timer);
  }, [rendered]);

  const handleDismiss = (id: string) => {
    setRendered((prev) => prev.map((item) => (item.id === id ? { ...item, exiting: true } : item)));
    window.setTimeout(() => onRemove(id), 180);
  };

  if (rendered.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-auto md:bottom-8 md:right-8 z-[150] flex flex-col gap-2.5 w-full max-w-sm px-4 md:px-0 pointer-events-none"
    >
      {rendered.map((toast) => (
        <div
          key={toast.id}
          data-exiting={toast.exiting ? 'true' : 'false'}
          className="mnac-toast-item bg-[#1a1a1a]/95 text-white p-4 rounded-2xl shadow-2xl border border-white/12 flex items-start gap-3.5 pointer-events-auto backdrop-blur-xl"
        >
          <div
            className={`p-2 rounded-full shrink-0 ${
              toast.type === 'achievement'
                ? 'bg-mnac-gold text-black'
                : toast.type === 'success'
                ? 'bg-emerald-500 text-white'
                : toast.type === 'error'
                ? 'bg-mnac-accent text-white'
                : 'bg-white/15 text-white'
            }`}
          >
            {toast.type === 'achievement' && <Trophy size={17} fill="currentColor" />}
            {toast.type === 'success' && <CheckCircle size={17} />}
            {toast.type === 'error' && <AlertCircle size={17} />}
            {toast.type === 'info' && <Info size={17} />}
          </div>

          <div className="flex-1 pt-0.5 min-w-0">
            <h4
              className={`font-semibold text-sm leading-tight ${
                toast.type === 'achievement' ? 'text-mnac-gold' : 'text-white'
              }`}
            >
              {toast.message}
            </h4>
            {toast.subMessage && (
              <p className="text-xs text-mnac-textSecondary mt-0.5 font-light leading-snug">
                {toast.subMessage}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDismiss(toast.id)}
            aria-label="Cerrar notificación"
            className="text-mnac-textSecondary hover:text-white active:scale-90 transition-[color,transform] duration-150 p-1"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
