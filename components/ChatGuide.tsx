import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Send,
  Sparkles,
  X,
  User as UserIcon,
  Maximize2,
  RotateCcw,
  Loader2
} from 'lucide-react';
import { UserRole } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS } from '../data/museumMap';
import { queryCuratorialAi, getPreloadedAudioPath } from '../services/geminiService';
import {
  PalauMessage,
  loadPalauThread,
  savePalauThread,
  clearPalauThread,
  getArtworkContextualPrompts
} from '../services/curatorialAiService';
import CuratorialResponseBlock from './CuratorialResponseBlock';
import { hapticService } from '../services/hapticService';
import { gsap, prefersReducedMotion, pressSquash, releaseRebound } from '../lib/gsapMotion';

interface ChatGuideProps {
  isOpen: boolean;
  onClose: () => void;
  userRole?: UserRole;
  savedArtIds?: string[];
  onToggleSave?: (id: string) => void;
  easyReading?: boolean;
  contextArtworkIdOverride?: string;
}

const ChatGuide: React.FC<ChatGuideProps> = ({
  isOpen,
  onClose,
  userRole = 'visitor',
  savedArtIds = [],
  onToggleSave,
  easyReading = false,
  contextArtworkIdOverride
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  // Montaje retenido para animar salida simétrica (Item #1)
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  const [messages, setMessages] = useState<PalauMessage[]>(() => loadPalauThread());
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [playingArtId, setPlayingArtId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startY: number;
    startTime: number;
    currentDy: number;
  }>({ active: false, startY: 0, startTime: 0, currentDy: 0 });

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const detectedArtworkId = useMemo(() => {
    if (contextArtworkIdOverride) return contextArtworkIdOverride;
    const match = location.pathname.match(/^\/artwork\/([^/]+)/);
    return match ? match[1] : undefined;
  }, [location.pathname, contextArtworkIdOverride]);

  const activeArtwork = useMemo(
    () => (detectedArtworkId ? ARTWORKS_DATA.find((a) => a.id === detectedArtworkId) : undefined),
    [detectedArtworkId]
  );

  useEffect(() => {
    const syncHandler = () => setMessages(loadPalauThread());
    window.addEventListener('mnac-palau-updated', syncHandler);
    return () => window.removeEventListener('mnac-palau-updated', syncHandler);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setMessages(loadPalauThread());
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (sheetRef.current) sheetRef.current.style.transform = '';
          if (backdropRef.current) backdropRef.current.style.opacity = '';
          setIsVisible(true);
          if (!prefersReducedMotion() && sheetRef.current) {
            const prompts = sheetRef.current.querySelectorAll('[data-quick-prompt]');
            if (prompts.length > 0) {
              gsap.fromTo(
                prompts,
                { y: 12, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.38, stagger: 0.045, delay: 0.12, ease: 'power3.out' }
              );
            }
          }
        });
      });
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 160);
      return () => cancelAnimationFrame(raf);
    } else {
      previewAudioRef.current?.pause();
      setPlayingArtId(null);
      setAudioProgress(0);
      setIsVisible(false);
      const timer = window.setTimeout(() => setShouldRender(false), 270);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // --- GESTO DIRECTO 1:1 EN ASA Y CABECERA DEL CAJÓN (SIN RE-RENDER POR FRAME) ---
  const handleSheetTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    dragStateRef.current = {
      active: true,
      startY: e.touches[0].clientY,
      startTime: performance.now(),
      currentDy: 0
    };
    if (sheetRef.current) sheetRef.current.style.transition = 'none';
    if (backdropRef.current) backdropRef.current.style.transition = 'none';
  };

  const handleSheetTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const rawDy = e.touches[0].clientY - dragStateRef.current.startY;
    // Resistencia elástica al estirar hacia arriba, seguimiento 1:1 hacia abajo
    const dy = rawDy < 0 ? rawDy * 0.18 : rawDy;
    dragStateRef.current.currentDy = dy;

    if (sheetRef.current) {
      sheetRef.current.style.transform = `translate3d(0, ${dy}px, 0)`;
    }
    if (backdropRef.current && dy >= 0) {
      const sheetHeight = sheetRef.current?.offsetHeight || 500;
      const ratio = Math.max(0, Math.min(1, 1 - dy / sheetHeight));
      backdropRef.current.style.opacity = String(ratio);
    }
  };

  const handleSheetTouchEnd = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;

    const dy = dragStateRef.current.currentDy;
    const elapsed = Math.max(1, performance.now() - dragStateRef.current.startTime);
    const velocity = dy / elapsed; // px/ms

    if (dy > 85 || velocity > 0.45) {
      hapticService.light();
      if (sheetRef.current) {
        sheetRef.current.style.transition = 'transform 260ms var(--ease-drawer), opacity 200ms var(--ease-out)';
        sheetRef.current.style.transform = 'translate3d(0, 100%, 0)';
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = 'opacity 220ms var(--ease-out)';
        backdropRef.current.style.opacity = '0';
      }
      onClose();
    } else {
      // Rebote elástico GSAP al soltar sin alcanzar umbral
      if (sheetRef.current && !prefersReducedMotion()) {
        gsap.to(sheetRef.current, {
          y: 0,
          duration: 0.55,
          ease: 'elastic.out(1.08, 0.5)',
          onComplete: () => {
            if (sheetRef.current) sheetRef.current.style.transform = '';
          }
        });
      } else if (sheetRef.current) {
        sheetRef.current.style.transform = '';
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = 'opacity 220ms var(--ease-out)';
        backdropRef.current.style.opacity = '';
      }
    }
  };

  const handleToggleAudioPreview = (artworkId: string) => {
    if (playingArtId === artworkId) {
      previewAudioRef.current?.pause();
      setPlayingArtId(null);
      setAudioProgress(0);
      return;
    }

    previewAudioRef.current?.pause();
    const audio = new Audio(getPreloadedAudioPath(artworkId, 'Aoede'));
    previewAudioRef.current = audio;
    setPlayingArtId(artworkId);
    setAudioProgress(0);
    audio.ontimeupdate = () => {
      if (audio.duration) setAudioProgress((audio.currentTime / audio.duration) * 100);
    };
    audio.onended = () => {
      setPlayingArtId(null);
      setAudioProgress(0);
    };
    audio.onerror = () => {
      setPlayingArtId(null);
      setAudioProgress(0);
    };
    audio.play().catch(() => {
      setPlayingArtId(null);
      setAudioProgress(0);
    });
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    hapticService.light();
    previewAudioRef.current?.pause();
    setPlayingArtId(null);
    setAudioProgress(0);

    const userMsg: PalauMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      contextArtworkId: activeArtwork?.id,
      timestamp: new Date().toISOString()
    };

    const nextWithUser = [...messages, userMsg];
    setMessages(nextWithUser);
    savePalauThread(nextWithUser);
    setInputValue('');
    setIsLoading(true);

    const history = messages.slice(-8).map((m) => ({
      role: m.role,
      parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }]
    }));

    try {
      const response = await queryCuratorialAi(history, trimmed, {
        role: userRole,
        contextArtworkId: activeArtwork?.id,
        easyReading
      });

      const aiMsg: PalauMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        content: response,
        contextArtworkId: activeArtwork?.id,
        timestamp: new Date().toISOString()
      };

      const updated = [...nextWithUser, aiMsg];
      setMessages(updated);
      savePalauThread(updated);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(inputValue);
  };

  const handleExpandToFullSearch = () => {
    hapticService.light();
    previewAudioRef.current?.pause();
    setPlayingArtId(null);
    onClose();
    const target = activeArtwork
      ? `/collection/ai-search?artwork=${activeArtwork.id}`
      : '/collection/ai-search';
    navigate(target);
  };

  const handleReset = () => {
    hapticService.light();
    previewAudioRef.current?.pause();
    setPlayingArtId(null);
    setAudioProgress(0);
    clearPalauThread();
    setMessages([]);
  };

  const quickPrompts = useMemo(() => {
    if (activeArtwork) {
      return getArtworkContextualPrompts(activeArtwork, userRole);
    }
    if (location.pathname.startsWith('/visit')) {
      return [
        '¿Qué 5 obras no me puedo perder si tengo 40 minutos?',
        '¿Cómo se dividen la Planta 0 y la Planta 1?',
        'Ruta de dragones y símbolos medievales'
      ];
    }
    return [
      '¿Qué significa el Pantocrátor de Taüll?',
      'Ruta de dragones y bestias medievales',
      'Obras sobre melancolía y silencio en Barcelona'
    ];
  }, [activeArtwork, userRole, location.pathname]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-[120] flex items-end md:items-center justify-center md:p-6 ${
        isVisible ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Backdrop oscuro vinculado */}
      <div
        ref={backdropRef}
        className={`absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Cajón Rápido con curva Vaul (--ease-drawer) en móvil y escala sutil en desktop */}
      <div
        ref={sheetRef}
        style={{
          transition: isVisible
            ? 'transform 360ms var(--ease-drawer), opacity 220ms var(--ease-out)'
            : 'transform 260ms var(--ease-drawer), opacity 180ms var(--ease-out)'
        }}
        className={`relative w-full h-[84dvh] md:h-[78vh] md:max-w-[540px] bg-mnac-bg text-mnac-textPrimary rounded-t-3xl md:rounded-3xl border-t md:border border-white/15 shadow-[0_-20px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden will-change-transform ${
          isVisible
            ? 'translate-y-0 md:scale-100 opacity-100'
            : 'translate-y-full md:translate-y-3 md:scale-[0.97] md:opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Zona de Arrastre (Asa + Cabecera) */}
        <div
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
          style={{ touchAction: 'none' }}
          className="bg-mnac-surface/90 border-b border-white/10 shrink-0 cursor-grab active:cursor-grabbing"
        >
          <div className="md:hidden pt-2.5 pb-1 flex justify-center">
            <div className="w-10 h-1 rounded-full bg-white/25" />
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-mnac-accent text-white flex items-center justify-center shrink-0 shadow-md">
                <Sparkles size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-serif italic text-lg text-white leading-none">
                    {userRole === 'teacher' ? 'Curator AI' : 'Palau'}
                  </h3>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-mnac-gold">
                    Cajón Rápido
                  </span>
                </div>
                <p className="text-[11px] text-mnac-textSecondary truncate mt-0.5">
                  {activeArtwork
                    ? `En sala: ${activeArtwork.title} (${ARTWORK_LOCATIONS[activeArtwork.id]?.roomCode || activeArtwork.period})`
                    : 'Desliza hacia abajo para cerrar'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Limpiar conversación"
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
                >
                  <RotateCcw size={15} />
                </button>
              )}
              {location.pathname !== '/collection/ai-search' && (
                <button
                  type="button"
                  onClick={handleExpandToFullSearch}
                  title="Expandir en Buscador IA completo"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-mnac-secondary hover:text-white active:scale-95 transition-all"
                >
                  <span className="hidden sm:inline">Estudio</span>
                  <Maximize2 size={13} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar cajón"
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-mnac-textSecondary hover:text-white active:scale-90 transition-all"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Cuerpo de Conversación / Sugerencias Contextuales */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5 scrollbar-hide">
          {activeArtwork && (
            <div className="p-3 rounded-2xl bg-mnac-surface border border-white/10 flex items-center gap-3">
              <img
                src={activeArtwork.imageUrl}
                alt={activeArtwork.title}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
              />
              <div className="min-w-0">
                <span className="block text-[9px] font-bold uppercase tracking-widest text-mnac-accent">
                  Contexto detectado automáticamente
                </span>
                <p className="text-xs sm:text-sm font-semibold text-white truncate">
                  {activeArtwork.title}
                </p>
                <p className="text-[11px] text-mnac-textSecondary truncate">
                  {activeArtwork.artist} · {ARTWORK_LOCATIONS[activeArtwork.id]?.roomCode || activeArtwork.period}
                </p>
              </div>
            </div>
          )}

          {messages.length === 0 && !isLoading && (
            <div className="space-y-3 pt-1">
              <p className="text-xs sm:text-sm text-mnac-textSecondary leading-relaxed">
                {activeArtwork
                  ? `Pregúntame cualquier detalle sobre "${activeArtwork.title}" o toca una sugerencia rápida:`
                  : 'Pregúntame por obras, símbolos, salas o crea un recorrido rápido desde donde estás:'}
              </p>
              <div className="flex flex-col gap-2">
                {quickPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    data-quick-prompt
                    onPointerDown={(e) => pressSquash(e.currentTarget)}
                    onPointerUp={(e) => releaseRebound(e.currentTarget)}
                    onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                    onClick={() => sendPrompt(prompt)}
                    className="text-left p-3 rounded-xl bg-mnac-surface/80 hover:bg-mnac-surface border border-white/10 hover:border-white/25 text-xs sm:text-sm text-mnac-secondary hover:text-white transition-colors duration-150 will-change-transform"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex w-full animate-crossfade ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'user' ? (
                <div className="flex items-center gap-2 max-w-[85%] flex-row-reverse">
                  <div className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0 text-white">
                    <UserIcon size={12} />
                  </div>
                  <div className="px-3.5 py-2 rounded-2xl rounded-tr-sm bg-mnac-accent text-white text-xs sm:text-sm">
                    {msg.content as string}
                  </div>
                </div>
              ) : (
                <div className="w-full rounded-2xl bg-mnac-surface border border-white/10 p-4">
                  <CuratorialResponseBlock
                    data={msg.content}
                    compact={true}
                    savedArtIds={savedArtIds}
                    onToggleSave={onToggleSave}
                    playingArtId={playingArtId}
                    audioProgress={audioProgress}
                    onToggleAudioPreview={handleToggleAudioPreview}
                    onSelectFollowUp={(prompt) => sendPrompt(prompt)}
                    onNavigateAway={onClose}
                  />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="p-4 rounded-2xl bg-mnac-surface/80 border border-white/10 flex items-center gap-2.5 text-xs text-mnac-secondary animate-crossfade">
              <Loader2 size={15} className="animate-spin text-mnac-accent" />
              <span>Consultando catálogo del MNAC...</span>
            </div>
          )}

          <div ref={messagesEndRef} className="h-1" />
        </div>

        {/* Barra de Entrada Inferior */}
        <div className="p-3.5 sm:p-4 bg-mnac-surface/95 border-t border-white/10 pb-safe shrink-0">
          <form onSubmit={handleFormSubmit} className="relative flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                activeArtwork
                  ? `Pregunta sobre "${activeArtwork.title}"...`
                  : 'Pregunta sobre una obra, símbolo o ruta...'
              }
              disabled={isLoading}
              className="flex-1 pl-4 pr-12 py-3 bg-mnac-bg border border-white/15 rounded-full focus:border-mnac-accent focus:outline-none text-sm text-white placeholder-mnac-textSecondary/70"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              aria-label="Enviar consulta"
              className="absolute right-1.5 w-9 h-9 rounded-full bg-mnac-accent text-white flex items-center justify-center disabled:opacity-40 active:scale-90 transition-transform duration-150"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatGuide;
