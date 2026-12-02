import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Palette,
  History,
  Eye,
  Brain,
  PenTool,
  Compass,
  Lightbulb,
  Zap,
  Headphones,
  Pause,
  Bookmark,
  MapPin,
  Navigation,
  ArrowUpRight
} from 'lucide-react';
import { CuratorialAiResponse, buildCustomItinerary } from '../services/curatorialAiService';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS } from '../data/museumMap';
import { hapticService } from '../services/hapticService';
import { captureSharedArtworkOrigin } from '../lib/gsapMotion';

interface CuratorialResponseBlockProps {
  data: CuratorialAiResponse | string;
  compact?: boolean;
  savedArtIds?: string[];
  onToggleSave?: (id: string) => void;
  playingArtId?: string | null;
  audioProgress?: number;
  onToggleAudioPreview?: (artworkId: string) => void;
  onSelectFollowUp?: (prompt: string) => void;
  onNavigateAway?: () => void;
}

const CuratorialResponseBlock: React.FC<CuratorialResponseBlockProps> = ({
  data,
  compact = false,
  savedArtIds = [],
  onToggleSave,
  playingArtId,
  audioProgress = 0,
  onToggleAudioPreview,
  onSelectFollowUp,
  onNavigateAway
}) => {
  const navigate = useNavigate();

      if (typeof data === 'string') {
    return <p data-easy-prose className="text-sm md:text-base text-mnac-textPrimary/90 leading-relaxed">{data}</p>;
  }

  const matchedArtworks = (data.matchedArtworkIds || [])
    .map((id) => ARTWORKS_DATA.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'palette':
        return <Palette size={15} className="text-mnac-accent" />;
      case 'history':
        return <History size={15} className="text-amber-300" />;
      case 'eye':
        return <Eye size={15} className="text-emerald-400" />;
      case 'brain':
        return <Brain size={15} className="text-purple-300" />;
      case 'technique':
        return <PenTool size={15} className="text-sky-300" />;
      case 'compass':
        return <Compass size={15} className="text-mnac-gold" />;
      default:
        return <Lightbulb size={15} className="text-mnac-gold" />;
    }
  };

  const handleLaunchCustomTour = () => {
    hapticService.medium();
    const title = data.suggestedTour?.title || data.headline;
    const desc = data.suggestedTour?.description || data.summary;
    const customTour = buildCustomItinerary(
      matchedArtworks.map((a) => a.id),
      title,
      desc
    );
    onNavigateAway?.();
    navigate('/tour/custom/play', { state: { customTour } });
  };

  const visibleCards = compact ? data.cards.slice(0, 2) : data.cards;

  return (
    <div className={compact ? 'space-y-4 w-full' : 'space-y-6 w-full'}>
      {/* 1. Síntesis Curatorial */}
      <div>
        <h3
          className={`font-serif italic text-white leading-tight tracking-tight mb-2 ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl md:text-3xl'
          }`}
        >
          {data.headline}
        </h3>
        <p data-easy-prose className="text-mnac-textPrimary/85 font-light text-sm md:text-base leading-relaxed">
          {data.summary}
        </p>
      </div>

      {/* 2. Obras Reales de la Colección Vinculadas */}
      {matchedArtworks.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mnac-textSecondary">
              Obras en Colección ({matchedArtworks.length})
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 -mx-1 px-1">
            {matchedArtworks.map((art) => {
              const loc = ARTWORK_LOCATIONS[art.id];
              const isSaved = savedArtIds.includes(art.id);
              const isPlayingThis = playingArtId === art.id;

              return (
                <div
                  key={art.id}
                  className={`shrink-0 snap-start rounded-2xl overflow-hidden bg-white/[0.04] border border-white/10 hover:border-white/25 transition-colors flex flex-col justify-between ${
                    compact ? 'w-[220px]' : 'w-[240px] sm:w-[255px]'
                  }`}
                >
                  <div>
                    <Link
                      to={`/artwork/${art.id}`}
                      onClick={(e) => {
                        hapticService.light();
                        captureSharedArtworkOrigin(art.id, e.currentTarget, art.imageUrl);
                        onNavigateAway?.();
                      }}
                      className="block relative aspect-[16/10] overflow-hidden bg-black group"
                    >
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                      {loc && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[9px] font-mono text-white/90">
                          {loc.roomCode}
                        </span>
                      )}
                      <span className="absolute bottom-2 right-2.5 w-6 h-6 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-white/80 group-hover:text-white group-hover:bg-mnac-accent group-hover:border-mnac-accent transition-colors">
                        <ArrowUpRight size={12} />
                      </span>
                    </Link>

                    <div className="p-3 pb-2">
                      <Link
                        to={`/artwork/${art.id}`}
                        onClick={() => {
                          hapticService.light();
                          onNavigateAway?.();
                        }}
                        className="block"
                      >
                        <h4 className="text-xs sm:text-sm font-semibold text-white truncate hover:text-mnac-accent transition-colors">
                          {art.title}
                        </h4>
                        <p className="text-[11px] text-mnac-textSecondary truncate mt-0.5">
                          {art.artist} · {art.year}
                        </p>
                      </Link>
                    </div>
                  </div>

                  {/* Controles rápidos: Mini-Audio, Mapa y Guardar */}
                  <div className="px-3 pb-3 pt-1 flex items-center gap-1.5">
                    {onToggleAudioPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          hapticService.light();
                          onToggleAudioPreview(art.id);
                        }}
                        className={`relative overflow-hidden flex-1 py-1.5 px-2.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-[transform,border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 ${
                          isPlayingThis
                            ? 'bg-mnac-accent/20 text-white border-mnac-accent'
                            : 'bg-white/5 text-white/90 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {isPlayingThis && (
                          <span
                            aria-hidden="true"
                            style={{
                              transform: `scaleX(${Math.max(0.05, Math.min(1, audioProgress / 100))})`
                            }}
                            className="absolute inset-0 origin-left bg-mnac-accent/45 transition-transform duration-150 ease-linear pointer-events-none"
                          />
                        )}
                        <span className="relative z-10 w-3 h-3 flex items-center justify-center">
                          <Pause
                            size={11}
                            className={`absolute transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                              isPlayingThis ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                            }`}
                          />
                          <Headphones
                            size={11}
                            className={`absolute transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                              isPlayingThis ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
                            }`}
                          />
                        </span>
                        <span className="relative z-10">
                          {isPlayingThis ? 'Pausar' : 'Audio'}
                        </span>
                        {isPlayingThis && (
                          <span className="relative z-10 flex items-end gap-[1.5px] h-2.5 ml-0.5" aria-hidden="true">
                            <span className="w-[2px] h-full rounded-full bg-white mnac-eq-bar-1" />
                            <span className="w-[2px] h-full rounded-full bg-white mnac-eq-bar-2" />
                            <span className="w-[2px] h-full rounded-full bg-white mnac-eq-bar-3" />
                          </span>
                        )}
                      </button>
                    )}

                    <Link
                      to={`/visit/map?artwork=${art.id}`}
                      onClick={() => {
                        hapticService.light();
                        onNavigateAway?.();
                      }}
                      title="Ubicar en el mapa"
                      className="p-1.5 rounded-full bg-white/5 border border-white/10 text-mnac-textSecondary hover:text-white hover:border-white/25 active:scale-90 transition-[color,border-color,transform] duration-150"
                    >
                      <MapPin size={13} />
                    </Link>

                    {onToggleSave && (
                      <button
                        type="button"
                        onClick={() => {
                          hapticService.light();
                          onToggleSave(art.id);
                        }}
                        title={isSaved ? 'Guardada' : 'Guardar obra'}
                        className={`p-1.5 rounded-full border active:scale-90 transition-[color,border-color,background-color,transform] duration-150 ${
                          isSaved
                            ? 'bg-mnac-accent/15 border-mnac-accent text-mnac-accent'
                            : 'bg-white/5 border-white/10 text-mnac-textSecondary hover:text-white hover:border-white/25'
                        }`}
                      >
                        <Bookmark
                          key={isSaved ? 'saved' : 'unsaved'}
                          size={13}
                          fill={isSaved ? 'currentColor' : 'none'}
                          className={isSaved ? 'animate-bookmark-pop' : ''}
                        />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Puente directo a TourPlayer si hay 2+ obras */}
          {matchedArtworks.length >= 2 && (
            <button
              type="button"
              onClick={handleLaunchCustomTour}
              className="w-full mt-1 p-3 rounded-xl bg-mnac-accent/12 hover:bg-mnac-accent/20 border border-mnac-accent/30 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-mnac-accent text-white flex items-center justify-center shrink-0">
                  <Navigation size={14} />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-white truncate">
                    {data.suggestedTour?.title || 'Iniciar recorrido con estas obras'}
                  </span>
                  <span className="block text-[10px] text-mnac-textSecondary">
                    {matchedArtworks.length} paradas ordenadas por planta · ~
                    {data.suggestedTour?.duration || matchedArtworks.length * 7} min · Mapa + Audioguía
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-mnac-accent shrink-0 group-hover:translate-x-0.5 transition-transform">
                Iniciar →
              </span>
            </button>
          )}
        </div>
      )}

      {/* 3. Tarjetas de Claves Curatoriales */}
      {visibleCards.length > 0 && (
        <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-2'} gap-2.5`}>
          {visibleCards.map((card, idx) => (
            <div
              key={idx}
              className="bg-white/[0.03] border border-white/10 rounded-xl p-3.5 hover:bg-white/[0.06] transition-colors"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <div className="p-1 rounded-md bg-black/50 border border-white/5">
                  {getIcon(card.icon)}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary">
                  {card.title}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-mnac-textPrimary/85 leading-relaxed">
                {card.content}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 4. Dato Curioso */}
      {data.curiosity && !compact && (
        <div className="bg-mnac-gold/10 border border-mnac-gold/25 rounded-xl p-3.5 flex gap-3 items-start">
          <div className="shrink-0 mt-0.5">
            <Zap size={16} className="text-mnac-gold fill-current" />
          </div>
          <div>
            <span className="block text-[9px] font-bold uppercase tracking-widest text-mnac-gold mb-0.5">
              Dato Curioso
            </span>
            <p className="text-xs sm:text-sm text-mnac-textPrimary/90 italic font-serif leading-relaxed">
              "{data.curiosity}"
            </p>
          </div>
        </div>
      )}

      {/* 5. Hilos de Exploración (Follow-Up Chips) */}
      {data.followUp && data.followUp.length > 0 && onSelectFollowUp && (
        <div className="pt-1">
          <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-mnac-textSecondary mb-2">
            Seguir explorando
          </span>
          <div className="flex flex-wrap gap-2">
            {data.followUp.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  hapticService.light();
                  onSelectFollowUp(item);
                }}
                className="text-left text-xs text-mnac-secondary hover:text-white bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 hover:border-white/25 rounded-full px-3.5 py-1.5 transition-all active:scale-95"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CuratorialResponseBlock;
