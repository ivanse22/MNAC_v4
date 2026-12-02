import React, { useMemo, useState, useEffect } from 'react';
import { ARTWORKS_DATA } from '../data/artworks';
import {
  Bookmark,
  FileText,
  Download,
  ArrowRight,
  Sparkles,
  RefreshCw,
  Check
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import OptimizedImage from '../components/OptimizedImage';
import { hapticService } from '../services/hapticService';
import { exportArtworkDossierPdf } from '../services/printableGuideService';
import { captureSharedArtworkOrigin } from '../lib/gsapMotion';

interface SavedPageProps {
  savedArtIds: string[];
  onToggleSave: (id: string) => void;
}

const NOTES_STORAGE_KEY = 'mnac_student_notes_v1';

const SavedPage: React.FC<SavedPageProps> = ({ savedArtIds, onToggleSave }) => {
  const savedArtworks = useMemo(
    () => ARTWORKS_DATA.filter((art) => savedArtIds.includes(art.id)),
    [savedArtIds]
  );

  const [notesById, setNotesById] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(NOTES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [savedNoteIndicatorId, setSavedNoteIndicatorId] = useState<string | null>(null);
  const [suggestionSeed, setSuggestionSeed] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notesById));
    } catch {
      // Ignore quota errors
    }
  }, [notesById]);

  const handleNoteChange = (artId: string, value: string) => {
    setNotesById((prev) => ({ ...prev, [artId]: value }));
    setSavedNoteIndicatorId(artId);
  };

  useEffect(() => {
    if (!savedNoteIndicatorId) return;
    const timer = window.setTimeout(() => setSavedNoteIndicatorId(null), 1400);
    return () => window.clearTimeout(timer);
  }, [savedNoteIndicatorId, notesById]);

  const recommendedArtwork = useMemo(() => {
    const available = ARTWORKS_DATA.filter((art) => !savedArtIds.includes(art.id));
    if (available.length === 0) return ARTWORKS_DATA[0];
    return available[suggestionSeed % available.length];
  }, [savedArtIds, suggestionSeed]);

  const handleExportDossier = () => {
    hapticService.medium();
    exportArtworkDossierPdf(
      'Colección Privada & Cuaderno de Estudio',
      'Archivo Personal · MNAC',
      savedArtworks,
      notesById,
      false
    );
  };

  return (
    <div className="min-h-screen bg-mnac-bg text-mnac-textPrimary flex flex-col pt-20 pb-24 md:pb-0">
      {/* Hero Section */}
      <div className="bg-mnac-surface border-b border-white/10 py-12 md:py-16 px-5 sm:px-6 md:px-12">
        <div className="max-w-[1920px] mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <Bookmark className="text-mnac-accent" size={22} />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mnac-accent">
              Mi Espacio
            </span>
          </div>
          <h1 className="font-serif italic text-4xl sm:text-5xl md:text-7xl text-white mb-4">
            Colección Privada
          </h1>
          <p
            data-easy-prose
            className="text-mnac-textSecondary font-light text-base md:text-xl max-w-2xl leading-relaxed"
          >
            Tu archivo personal de obras maestras. Añade notas de estudio, se guardan automáticamente en tu dispositivo y puedes exportarlas como dossier PDF.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow max-w-[1920px] mx-auto px-5 sm:px-6 md:px-12 py-10 w-full">
        {savedArtworks.length > 0 ? (
          <div className="animate-slide-up">
            {/* Toolbar */}
            <div className="flex flex-wrap justify-between items-center gap-4 mb-8 border-b border-white/10 pb-4">
              <span className="text-xs font-bold uppercase tracking-widest text-mnac-textSecondary">
                {savedArtworks.length} {savedArtworks.length === 1 ? 'Obra Guardada' : 'Obras Guardadas'}
              </span>
              <button
                type="button"
                onClick={handleExportDossier}
                className="flex items-center gap-2 bg-mnac-accent text-white rounded-full px-5 py-3 text-xs font-bold uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all shadow-lg"
              >
                <Download size={15} /> Generar Dossier PDF
              </button>
            </div>

            {/* Responsive Masonry Grid */}
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
              {savedArtworks.map((art) => (
                <div
                  key={art.id}
                  data-hc-surface
                  className="break-inside-avoid bg-mnac-surface p-4 sm:p-5 rounded-3xl border border-white/10 group hover:border-white/25 transition-all duration-300"
                >
                  <div className="relative mb-4 overflow-hidden rounded-2xl bg-black">
                    <Link
                      to={`/artwork/${art.id}`}
                      onClick={(e) => {
                        hapticService.light();
                        captureSharedArtworkOrigin(art.id, e.currentTarget, art.imageUrl);
                      }}
                      className="block"
                    >
                      <OptimizedImage
                        src={art.imageUrl}
                        alt={art.title}
                        className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </Link>
                    <div className="absolute top-3 right-3">
                      <button
                        type="button"
                        aria-label={`Quitar ${art.title} de guardados`}
                        onClick={() => {
                          hapticService.light();
                          onToggleSave(art.id);
                        }}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-black/70 backdrop-blur-md text-mnac-accent rounded-full border border-white/15 active:scale-95 transition-transform"
                      >
                        <Bookmark size={16} fill="currentColor" />
                      </button>
                    </div>
                  </div>

                  <div className="mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-mnac-accent block mb-1">
                      {art.period} · {art.year}
                    </span>
                    <h3 className="font-serif italic text-2xl text-white leading-tight mb-1">
                      <Link
                        to={`/artwork/${art.id}`}
                        className="hover:text-mnac-accent transition-colors"
                      >
                        {art.title}
                      </Link>
                    </h3>
                    <p className="text-xs font-semibold text-mnac-textSecondary">{art.artist}</p>
                  </div>

                  {/* Persistent Dark Personal Note Area */}
                  <div className="bg-black/45 p-3.5 rounded-2xl border border-white/10 focus-within:border-mnac-accent transition-colors">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary">
                        <FileText size={12} className="text-mnac-accent" />
                        Nota de estudio
                      </span>
                      {savedNoteIndicatorId === art.id && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                          <Check size={11} /> Guardado
                        </span>
                      )}
                    </div>
                    <textarea
                      aria-label={`Nota personal sobre ${art.title}`}
                      placeholder="Escribe aquí tus observaciones o apuntes..."
                      value={notesById[art.id] || ''}
                      onChange={(e) => handleNoteChange(art.id, e.target.value)}
                      className="w-full bg-transparent text-sm text-white placeholder-mnac-textSecondary/50 focus:outline-none resize-none leading-relaxed"
                      rows={3}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* --- DARK EDITORIAL EMPTY STATE --- */
          <div className="flex flex-col items-center justify-center py-8 animate-fade-in">
            <div
              data-hc-surface
              className="max-w-4xl w-full bg-mnac-surface border border-white/12 shadow-2xl rounded-3xl overflow-hidden flex flex-col md:flex-row"
            >
              {/* Imagen de recomendación */}
              <div className="md:w-1/2 relative min-h-[280px] md:min-h-[380px] bg-black">
                <Link
                  to={`/artwork/${recommendedArtwork.id}`}
                  onClick={(e) => {
                    hapticService.light();
                    captureSharedArtworkOrigin(
                      recommendedArtwork.id,
                      e.currentTarget,
                      recommendedArtwork.imageUrl
                    );
                  }}
                  className="block absolute inset-0"
                >
                  <OptimizedImage
                    src={recommendedArtwork.imageUrl}
                    alt={recommendedArtwork.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                <div className="absolute top-4 left-4 bg-black/75 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest text-white">
                  Sugerencia Curatorial
                </div>
                <button
                  type="button"
                  onClick={() => {
                    hapticService.light();
                    setSuggestionSeed((s) => s + 1);
                  }}
                  aria-label="Mostrar otra obra sugerida"
                  className="absolute top-4 right-4 min-w-[40px] min-h-[40px] rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-white hover:border-mnac-accent flex items-center justify-center transition-colors"
                >
                  <RefreshCw size={15} />
                </button>
              </div>

              {/* Contenido de texto */}
              <div className="md:w-1/2 p-7 sm:p-10 md:p-12 flex flex-col justify-center">
                <div className="mb-6">
                  <span className="text-mnac-accent text-[10px] font-bold uppercase tracking-[0.2em] mb-2.5 flex items-center gap-2">
                    <Sparkles size={14} /> Tu colección está vacía
                  </span>
                  <h2 className="font-serif italic text-3xl md:text-4xl text-white mb-3 leading-tight">
                    Toda gran colección comienza con una primera obra.
                  </h2>
                  <p data-easy-prose className="text-mnac-textSecondary font-light leading-relaxed mb-4">
                    Empieza guardando <strong className="text-white font-semibold">{recommendedArtwork.title}</strong> de{' '}
                    <strong className="text-white font-semibold">{recommendedArtwork.artist}</strong> ({recommendedArtwork.year}) o explora libremente las salas del museo.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleSave(recommendedArtwork.id)}
                    className="flex-1 bg-mnac-accent text-white rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <Bookmark size={15} /> Guardar Obra
                  </button>
                  <Link
                    to="/collection"
                    className="flex-1 border border-white/20 text-white rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-widest hover:border-white hover:bg-white/5 transition-all flex items-center justify-center gap-2"
                  >
                    Explorar Archivo <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>

            <p className="mt-8 text-mnac-textSecondary text-xs italic font-serif text-center">
              «El coleccionismo es la única manera de detener el tiempo.» — Walter Benjamin
            </p>
          </div>
        )}
      </div>

      <Footer role="student" />
    </div>
  );
};

export default SavedPage;
