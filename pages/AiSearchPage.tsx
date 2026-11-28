import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  ArrowRight,
  Command,
  User,
  Loader2,
  RotateCcw,
  X,
  Compass,
  Heart,
  Eye,
  BookOpen,
  LucideIcon
} from 'lucide-react';
import { UserRole } from '../types';
import { IMAGES } from '../data/images';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS } from '../data/museumMap';
import { queryCuratorialAi, getPreloadedAudioPath } from '../services/geminiService';
import {
  CuratorialAiResponse,
  PalauMessage,
  loadPalauThread,
  savePalauThread,
  clearPalauThread,
  getArtworkContextualPrompts
} from '../services/curatorialAiService';
import CuratorialResponseBlock from '../components/CuratorialResponseBlock';
import SlidingPillGroup from '../components/SlidingPillGroup';
import { hapticService } from '../services/hapticService';

interface AiSearchPageProps {
  userRole: UserRole;
  savedArtIds?: string[];
  onToggleSave?: (id: string) => void;
  easyReading?: boolean;
}

type IntentMode = 'all' | 'emotion' | 'symbolism' | 'routes';

const INTENT_PROMPTS: Record<
  IntentMode,
  { label: string; icon: LucideIcon; items: { title: string; tag: string; thumb: string }[] }
> = {
  all: {
    label: 'Destacados',
    icon: Sparkles,
    items: [
      {
        title: '¿Qué significa el Pantocrátor de Taüll?',
        tag: 'Románico · P0',
        thumb: IMAGES.artworks.pantocrator
      },
      {
        title: 'Ruta de dragones y bestias medievales',
        tag: 'Exploración · 25 min',
        thumb: IMAGES.artworks.santJordi
      },
      {
        title: 'Mujeres y modernidad en la Barcelona de 1900',
        tag: 'Modernismo · P1',
        thumb: IMAGES.artworks.jovenDecadente
      }
    ]
  },
  emotion: {
    label: 'Por Emoción',
    icon: Heart,
    items: [
      {
        title: 'Obras que transmiten calma, silencio y melancolía',
        tag: 'Atmósfera',
        thumb: IMAGES.artworks.desconsol
      },
      {
        title: 'Escenas de tensión social y multitud en Barcelona',
        tag: 'Crónica Viva',
        thumb: IMAGES.artworks.laCarga
      },
      {
        title: 'Luz mística y recogimiento en el Siglo de Oro',
        tag: 'Claroscuro',
        thumb: IMAGES.artworks.agnusDei
      }
    ]
  },
  symbolism: {
    label: 'Simbolismo',
    icon: Eye,
    items: [
      {
        title: '¿Qué insectos y plantas esconde La Piedad Desplà?',
        tag: 'Detalle Oculto',
        thumb: IMAGES.artworks.retabloPiedad
      },
      {
        title: 'El uso del pan de oro en los retablos góticos',
        tag: 'Técnica & Luz',
        thumb: IMAGES.artworks.consagracionAgustin
      },
      {
        title: '¿Por qué Cristo tiene los ojos abiertos en la Majestat Batlló?',
        tag: 'Iconografía',
        thumb: IMAGES.artworks.majestatBatllo
      }
    ]
  },
  routes: {
    label: 'Rutas a Medida',
    icon: Compass,
    items: [
      {
        title: 'Imprescindibles del museo si tengo 40 minutos',
        tag: '2 Plantas · 6 Obras',
        thumb: IMAGES.artworks.pantocrator
      },
      {
        title: 'De París a Barcelona: Casas, Rusiñol y Nonell',
        tag: 'Planta 1 · 30 min',
        thumb: IMAGES.artworks.paredVerde
      },
      {
        title: 'Maestros de la luz: El Greco y Zurbarán',
        tag: 'Planta 0 · 20 min',
        thumb: IMAGES.artworks.sanPedroPablo
      }
    ]
  }
};

const TEACHER_PROMPTS = [
  {
    title: 'Evolución del Románico al Gótico para Secundaria',
    tag: 'Secuencia Didáctica',
    thumb: IMAGES.artworks.pantocrator
  },
  {
    title: 'Perspectiva de género entre Casas e Isidre Nonell',
    tag: 'Debate en Aula',
    thumb: IMAGES.artworks.estudiNonell
  },
  {
    title: 'Técnicas pictóricas: del temple y oro al óleo flamenco',
    tag: 'Análisis Material',
    thumb: IMAGES.artworks.consagracionAgustin
  }
];

const AiSearchPage: React.FC<AiSearchPageProps> = ({
  userRole,
  savedArtIds = [],
  onToggleSave,
  easyReading = false
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [intentMode, setIntentMode] = useState<IntentMode>('all');

  const [messages, setMessages] = useState<PalauMessage[]>(() => loadPalauThread());
  const [isLoading, setIsLoading] = useState(false);

  // Obra activa si llegamos desde /artwork/:id o ?artwork=art-X
  const artworkParam = searchParams.get('artwork');
  const [contextArtworkId, setContextArtworkId] = useState<string | undefined>(
    artworkParam || undefined
  );

  // Mini-reproductor neuronal integrado
  const [playingArtId, setPlayingArtId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const handledQueryParamRef = useRef<string | null>(null);

  const contextArtwork = useMemo(
    () => (contextArtworkId ? ARTWORKS_DATA.find((a) => a.id === contextArtworkId) : undefined),
    [contextArtworkId]
  );

  useEffect(() => {
    if (artworkParam) {
      setContextArtworkId(artworkParam);
    }
  }, [artworkParam]);

  // Sincronizar cambios externos (ej. desde el cajón rápido ChatGuide)
  useEffect(() => {
    const syncHandler = () => {
      setMessages(loadPalauThread());
    };
    window.addEventListener('mnac-palau-updated', syncHandler);
    return () => window.removeEventListener('mnac-palau-updated', syncHandler);
  }, []);

  // Atajo global Cmd+K / Ctrl+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Limpiar audio al desmontar
  useEffect(() => {
    return () => {
      previewAudioRef.current?.pause();
      previewAudioRef.current = null;
    };
  }, []);

  // Auto-scroll suave al añadir mensajes
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isLoading]);

  const handleToggleAudioPreview = (artworkId: string) => {
    if (playingArtId === artworkId) {
      previewAudioRef.current?.pause();
      setPlayingArtId(null);
      setAudioProgress(0);
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }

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

  const handleSearch = async (textOverride?: string) => {
    const textToSearch = (textOverride ?? query).trim();
    if (!textToSearch || isLoading) return;

    hapticService.light();
    previewAudioRef.current?.pause();
    setPlayingArtId(null);

    const userMsg: PalauMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: textToSearch,
      contextArtworkId,
      timestamp: new Date().toISOString()
    };

    const updatedWithUser = [...messages, userMsg];
    setMessages(updatedWithUser);
    savePalauThread(updatedWithUser);
    setQuery('');
    setIsLoading(true);

    const history = messages.slice(-8).map((m) => ({
      role: m.role,
      parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }]
    }));

    try {
      const structured: CuratorialAiResponse = await queryCuratorialAi(history, textToSearch, {
        role: userRole,
        contextArtworkId,
        easyReading
      });

      const aiMsg: PalauMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        content: structured,
        contextArtworkId,
        timestamp: new Date().toISOString()
      };

      const finalMessages = [...updatedWithUser, aiMsg];
      setMessages(finalMessages);
      savePalauThread(finalMessages);
    } finally {
      setIsLoading(false);
    }
  };

  // Ejecutar ?q=... automáticamente si viene desde Colección u otra vista
  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam && handledQueryParamRef.current !== qParam) {
      handledQueryParamRef.current = qParam;
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
      handleSearch(qParam);
    }
  }, [searchParams]);

  const handleResetConversation = () => {
    hapticService.light();
    previewAudioRef.current?.pause();
    setPlayingArtId(null);
    clearPalauThread();
    setMessages([]);
  };

  const handleClearArtworkContext = () => {
    hapticService.light();
    setContextArtworkId(undefined);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('artwork');
    setSearchParams(nextParams, { replace: true });
  };

  const hasInteracted = messages.length > 0 || isLoading;

  const activeSuggestions = useMemo(() => {
    if (contextArtwork) {
      const prompts = getArtworkContextualPrompts(contextArtwork, userRole);
      return prompts.map((p, idx) => ({
        title: p,
        tag: idx === 0 ? 'Mirada de cerca' : idx === 1 ? 'Contexto' : 'Conexiones',
        thumb: contextArtwork.imageUrl
      }));
    }
    if (userRole === 'teacher' && intentMode === 'all') {
      return TEACHER_PROMPTS;
    }
    return INTENT_PROMPTS[intentMode].items;
  }, [contextArtwork, userRole, intentMode]);

  return (
    <div className="relative min-h-[100dvh] w-full bg-mnac-bg text-mnac-textPrimary overflow-hidden flex flex-col">
      {/* --- FONDO EDITORIAL SUTIL --- */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 scale-105 transition-opacity duration-700"
          style={{
            backgroundImage: `url("${contextArtwork ? contextArtwork.imageUrl : IMAGES.tours.hero}")`
          }}
        />
        <div
          className={`absolute inset-0 transition-colors duration-700 ${
            hasInteracted ? 'bg-mnac-bg/92' : 'bg-mnac-bg/80'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-mnac-bg via-mnac-bg/65 to-mnac-bg/90" />
      </div>

      {/* --- CONTENEDOR PRINCIPAL CON SAFE AREAS (HEADER & DOCK) --- */}
      <div className="relative z-10 flex-1 flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 pt-24 pb-32">
        {/* Barra superior de sesión cuando ya hay conversación */}
        {hasInteracted && (
          <div className="flex items-center justify-between py-2.5 mb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-mnac-gold" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-mnac-secondary">
                {userRole === 'teacher' ? 'Curator AI · Investigación' : 'Palau · Buscador Curatorial'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetConversation}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary hover:text-white active:scale-95 transition-all"
            >
              <RotateCcw size={12} /> Nueva consulta
            </button>
          </div>
        )}

        {/* --- ESTADO INICIAL: DESCUBRIMIENTO VISUAL --- */}
        {!hasInteracted && (
          <div className="flex-1 flex flex-col justify-center items-center my-auto py-4">
            <div className="mb-5 flex items-center gap-2 px-3.5 py-1.5 bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-full">
              <Sparkles size={12} className="text-mnac-gold" />
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-mnac-secondary">
                {userRole === 'teacher' ? 'Archivo Pedagógico Inteligente' : 'Buscador Curatorial MNAC'}
              </span>
            </div>

            <h1 className="font-serif italic text-5xl sm:text-6xl md:text-7xl text-white mb-3 text-center tracking-tight leading-none">
              {userRole === 'teacher' ? 'Curator AI' : 'Palau'}
            </h1>
            <p className="text-mnac-textSecondary font-light text-sm sm:text-base text-center max-w-xl mb-7 leading-relaxed">
              {userRole === 'teacher'
                ? 'Explora conexiones curriculares, técnicas artísticas y secuencias de obras reales del museo.'
                : 'Busca por emociones, símbolos ocultos, épocas o pide una ruta a medida con mapa y audioguía.'}
            </p>

            {/* Píldora de Obra en Foco (si viene desde /artwork/:id) */}
            {contextArtwork && (
              <div className="mb-6 inline-flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-full bg-mnac-surface/90 border border-mnac-accent/40 shadow-lg max-w-full">
                <img
                  src={contextArtwork.imageUrl}
                  alt={contextArtwork.title}
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0 text-left">
                  <span className="block text-[9px] font-bold uppercase tracking-widest text-mnac-accent">
                    Consultando sobre esta obra
                  </span>
                  <Link
                    to={`/artwork/${contextArtwork.id}`}
                    className="block text-xs font-semibold text-white truncate hover:underline"
                  >
                    {contextArtwork.title} · {ARTWORK_LOCATIONS[contextArtwork.id]?.roomCode || contextArtwork.period}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={handleClearArtworkContext}
                  title="Quitar filtro de obra"
                  className="p-1 rounded-full hover:bg-white/10 text-mnac-textSecondary hover:text-white"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Selector de Modos de Exploración con Cápsula Deslizante (Item E) */}
            {!contextArtwork && (
              <div className="max-w-full mb-6">
                <SlidingPillGroup<IntentMode>
                  value={intentMode}
                  onChange={setIntentMode}
                  activeBgClassName="bg-white shadow-md"
                  activeTextClassName="text-black"
                  pillSize="sm"
                  options={(Object.keys(INTENT_PROMPTS) as IntentMode[]).map((modeKey) => {
                    const ModeIcon = INTENT_PROMPTS[modeKey].icon;
                    return {
                      id: modeKey,
                      label:
                        modeKey === 'all' && userRole === 'teacher' ? (
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen size={12} /> Aula
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <ModeIcon size={12} /> {INTENT_PROMPTS[modeKey].label}
                          </span>
                        )
                    };
                  })}
                />
              </div>
            )}
          </div>
        )}

        {/* --- HILO DE RESULTADOS CURATORIALES --- */}
        {hasInteracted && (
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto space-y-6 pr-1 mb-5 scrollbar-hide"
          >
            {contextArtwork && (
              <div className="inline-flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-mnac-surface border border-white/15 text-xs">
                <img
                  src={contextArtwork.imageUrl}
                  alt={contextArtwork.title}
                  className="w-5 h-5 rounded-full object-cover"
                />
                <span className="text-mnac-secondary truncate">
                  En foco: <strong className="text-white">{contextArtwork.title}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleClearArtworkContext}
                  className="text-mnac-textSecondary hover:text-white"
                >
                  <X size={12} />
                </button>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
              >
                {msg.role === 'user' ? (
                  <div className="flex items-center gap-2.5 max-w-[85%] flex-row-reverse">
                    <div className="w-7 h-7 rounded-full bg-white/15 border border-white/15 flex items-center justify-center shrink-0 text-white">
                      <User size={13} />
                    </div>
                    <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm bg-white/10 border border-white/15 text-white text-sm sm:text-base font-light">
                      {msg.content as string}
                    </div>
                  </div>
                ) : (
                  <div className="w-full rounded-2xl bg-mnac-surface/90 backdrop-blur-md border border-white/10 p-4 sm:p-6 shadow-xl">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-full bg-mnac-accent text-white flex items-center justify-center">
                        <Sparkles size={12} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mnac-gold">
                        Selección Curatorial
                      </span>
                    </div>
                    <CuratorialResponseBlock
                      data={msg.content}
                      savedArtIds={savedArtIds}
                      onToggleSave={onToggleSave}
                      playingArtId={playingArtId}
                      audioProgress={audioProgress}
                      onToggleAudioPreview={handleToggleAudioPreview}
                      onSelectFollowUp={(prompt) => handleSearch(prompt)}
                    />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="w-full rounded-2xl bg-mnac-surface/80 border border-white/10 p-5 flex items-center gap-3 animate-fade-in">
                <Loader2 size={18} className="text-mnac-accent animate-spin shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-widest text-mnac-secondary">
                  Consultando obras y salas del MNAC...
                </span>
              </div>
            )}
          </div>
        )}

        {/* --- BARRA DE BÚSQUEDA CURATORIAL --- */}
        <div className="w-full relative z-20">
          <div
            className={`relative flex items-center bg-mnac-surface/95 backdrop-blur-xl border rounded-2xl p-1.5 sm:p-2 shadow-2xl transition-all ${
              isFocused ? 'border-mnac-accent/60 ring-2 ring-mnac-accent/20' : 'border-white/15 hover:border-white/25'
            }`}
          >
            <div className="pl-3.5 pr-2.5 text-mnac-textSecondary">
              <Search size={19} />
            </div>

            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={
                contextArtwork
                  ? `Pregunta algo sobre "${contextArtwork.title}"...`
                  : hasInteracted
                  ? 'Profundiza o pide otra ruta...'
                  : 'Busca por tema, emoción, símbolo u obra...'
              }
              disabled={isLoading}
              className="flex-1 bg-transparent border-none outline-none py-3 text-sm sm:text-base text-white placeholder-mnac-textSecondary/70 font-light disabled:opacity-50"
              autoComplete="off"
            />

            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-2 text-mnac-textSecondary hover:text-white"
                aria-label="Limpiar texto"
              >
                <X size={15} />
              </button>
            )}

            {!hasInteracted && !query && (
              <div className="hidden md:flex items-center gap-1 mr-2.5 px-2 py-1 rounded-md border border-white/10 bg-white/5 text-[10px] text-mnac-textSecondary font-mono">
                <Command size={10} /> K
              </div>
            )}

            <button
              type="button"
              onClick={() => handleSearch()}
              disabled={!query.trim() || isLoading}
              className={`h-11 w-11 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                query.trim()
                  ? 'bg-mnac-accent text-white hover:opacity-90 active:scale-95 shadow-lg'
                  : 'bg-white/5 text-mnac-textSecondary'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
              aria-label="Buscar"
            >
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
            </button>
          </div>

          {/* --- TARJETAS VISUALES DE SUGERENCIA (En estado inicial) --- */}
          {!hasInteracted && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
              {activeSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSearch(item.title)}
                  className="group bg-mnac-surface/75 hover:bg-mnac-surface border border-white/10 hover:border-white/25 p-3.5 rounded-2xl text-left transition-all active:scale-[0.98] flex items-center gap-3.5"
                >
                  <img
                    src={item.thumb}
                    alt=""
                    loading="lazy"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10 group-hover:scale-105 transition-transform"
                  />
                  <div className="min-w-0">
                    <span className="block text-[9px] font-bold uppercase tracking-widest text-mnac-accent mb-0.5">
                      {item.tag}
                    </span>
                    <span className="block text-xs sm:text-sm font-medium text-mnac-secondary group-hover:text-white leading-snug line-clamp-2">
                      {item.title}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiSearchPage;
