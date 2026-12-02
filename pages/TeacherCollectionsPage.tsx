import React, { useState, useEffect } from 'react';
import { TeacherCollection } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import {
  Download,
  Plus,
  Trash2,
  BookOpen,
  FileText,
  Share2,
  PenTool,
  Check,
  X
} from 'lucide-react';
import Footer from '../components/Footer';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/images';
import { hapticService } from '../services/hapticService';
import { exportArtworkDossierPdf } from '../services/printableGuideService';

interface TeacherCollectionsPageProps {
  savedArtIds: string[];
  onToggleSave: (id: string) => void;
}

const TEACHER_NOTES_KEY = 'mnac_teacher_notes_v1';
const TEACHER_LIBRARY_KEY = 'mnac_teacher_library_v1';

const DEFAULT_COLLECTIONS: TeacherCollection[] = [
  {
    id: 'c1',
    title: 'El Románico y el Simbolismo',
    subject: 'Historia del Arte',
    level: '2º Bachillerato',
    artworkCount: 4,
    date: '12 Oct, 2025',
    coverImage: IMAGES.collections.romanicoSimbolismo
  },
  {
    id: 'c2',
    title: 'La figura de la mujer en el s. XIX',
    subject: 'Valores Éticos',
    level: '4º ESO',
    artworkCount: 4,
    date: '25 Nov, 2025',
    coverImage: IMAGES.collections.mujerXIX
  },
  {
    id: 'c3',
    title: 'Vanguardia y Surrealismo Catalán',
    subject: 'Educación Plástica',
    level: '1º Bachillerato',
    artworkCount: 3,
    date: '10 Ene, 2026',
    coverImage: IMAGES.collections.animalesFantasticos
  }
];

const TeacherCollectionsPage: React.FC<TeacherCollectionsPageProps> = ({
  savedArtIds,
  onToggleSave
}) => {
  const currentWorks = ARTWORKS_DATA.filter((art) => savedArtIds.includes(art.id));

  const [notesById, setNotesById] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(TEACHER_NOTES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [collections, setCollections] = useState<TeacherCollection[]>(() => {
    try {
      const raw = localStorage.getItem(TEACHER_LIBRARY_KEY);
      return raw ? JSON.parse(raw) : DEFAULT_COLLECTIONS;
    } catch {
      return DEFAULT_COLLECTIONS;
    }
  });

  const [isCreatingGuide, setIsCreatingGuide] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Historia del Arte');
  const [newLevel, setNewLevel] = useState('2º Bachillerato');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(TEACHER_NOTES_KEY, JSON.stringify(notesById));
    } catch {
      // Ignore storage errors
    }
  }, [notesById]);

  useEffect(() => {
    try {
      localStorage.setItem(TEACHER_LIBRARY_KEY, JSON.stringify(collections));
    } catch {
      // Ignore storage errors
    }
  }, [collections]);

  const handleExportDraftPdf = () => {
    hapticService.medium();
    const worksToExport = currentWorks.length > 0 ? currentWorks : ARTWORKS_DATA.slice(0, 4);
    exportArtworkDossierPdf(
      'Guía Pedagógica — Clase en Borrador',
      'Área Docente · MNAC',
      worksToExport,
      notesById,
      true
    );
  };

  const handleSaveNewGuide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    hapticService.success();
    const created: TeacherCollection = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      subject: newSubject.trim() || 'Historia del Arte',
      level: newLevel.trim() || 'Secundaria',
      artworkCount: Math.max(1, currentWorks.length),
      date: new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
      coverImage: currentWorks[0]?.imageUrl || IMAGES.collections.romanicoSimbolismo
    };
    setCollections((prev) => [created, ...prev]);
    setNewTitle('');
    setIsCreatingGuide(false);
  };

  const handleShareCollection = async (col: TeacherCollection) => {
    hapticService.light();
    const shareText = `Guía docente MNAC: "${col.title}" (${col.subject} · ${col.level})`;
    if (navigator.share) {
      try {
        await navigator.share({ title: col.title, text: shareText, url: window.location.href });
        return;
      } catch {
        // User cancelled
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(`${shareText} — ${window.location.href}`);
      setCopiedId(col.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleExportCollectionPdf = (col: TeacherCollection) => {
    hapticService.medium();
    const sampleWorks = ARTWORKS_DATA.slice(0, Math.min(col.artworkCount, ARTWORKS_DATA.length));
    exportArtworkDossierPdf(
      col.title,
      `${col.subject} · ${col.level} · Guía Docente MNAC`,
      sampleWorks,
      notesById,
      true
    );
  };

  return (
    <div className="bg-mnac-bg min-h-screen flex flex-col pt-24 text-mnac-textPrimary">
      {/* HEADER SECCIÓN */}
      <div className="bg-mnac-surface border-b border-white/10 py-12 px-6 md:px-12">
        <div className="max-w-[1920px] mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-mnac-accent/20 rounded-lg">
              <PenTool size={20} className="text-mnac-accent" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-mnac-textSecondary">
              Espacio Docente
            </span>
          </div>
          <h1 className="font-serif italic text-5xl md:text-7xl text-white mb-6">
            Mis Colecciones
          </h1>
          <p data-easy-prose className="text-xl text-mnac-textSecondary font-light max-w-3xl">
            Gestiona tus listas de obras para preparar clases, añade notas pedagógicas persistentes y exporta guías listas para el aula.
          </p>
        </div>
      </div>

      <div className="flex-grow max-w-[1920px] mx-auto px-6 md:px-12 py-12 w-full">
        {/* SECCIÓN 1: BORRADOR ACTIVO */}
        <section className="mb-20 animate-slide-up">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-white/10 pb-4 gap-6">
            <div>
              <h2 className="text-2xl font-serif text-white flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                Clase en Borrador
                <span className="text-sm font-sans font-bold bg-white/10 px-2.5 py-1 rounded-full text-gray-200 not-italic ml-2">
                  {currentWorks.length} obras
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportDraftPdf}
                className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest border border-white/25 rounded-full text-white px-5 py-3 hover:bg-white hover:text-black transition-all"
              >
                <Download size={15} /> Exportar PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  setIsCreatingGuide((v) => !v);
                }}
                className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest bg-mnac-accent rounded-full text-white px-5 py-3 hover:opacity-90 transition-all shadow-lg"
              >
                <Plus size={15} /> Guardar en Biblioteca
              </button>
            </div>
          </div>

          {isCreatingGuide && (
            <form
              onSubmit={handleSaveNewGuide}
              data-hc-surface
              className="mb-8 p-6 rounded-3xl bg-mnac-surface border border-mnac-accent/40 shadow-xl animate-modal-in"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-sans font-bold text-lg text-white">
                  Guardar borrador actual como Guía Docente
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreatingGuide(false)}
                  aria-label="Cancelar creación de guía"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Título de la sesión (ej. Luz y Gótico Catalán)"
                  className="bg-black/45 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white placeholder-mnac-textSecondary/60 focus:outline-none focus:border-mnac-accent"
                />
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Asignatura"
                  className="bg-black/45 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white placeholder-mnac-textSecondary/60 focus:outline-none focus:border-mnac-accent"
                />
                <input
                  type="text"
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                  placeholder="Nivel educativo"
                  className="bg-black/45 border border-white/15 rounded-2xl px-4 py-3 text-sm text-white placeholder-mnac-textSecondary/60 focus:outline-none focus:border-mnac-accent"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-mnac-accent text-white px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
                >
                  Guardar Guía ({Math.max(1, currentWorks.length)} obras)
                </button>
              </div>
            </form>
          )}

          {currentWorks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {currentWorks.map((art) => (
                <div
                  key={art.id}
                  data-hc-surface
                  className="bg-mnac-surface p-4 rounded-2xl shadow-sm border border-white/10 group hover:border-white/25 transition-all"
                >
                  <div className="flex gap-4 mb-4">
                    <Link to={`/artwork/${art.id}`} className="shrink-0">
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        className="w-20 h-20 object-cover rounded-xl opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link to={`/artwork/${art.id}`}>
                        <h4 className="font-serif text-lg leading-tight truncate text-white hover:text-mnac-accent transition-colors">
                          {art.title}
                        </h4>
                      </Link>
                      <p className="text-xs text-mnac-textSecondary uppercase mt-1">{art.artist}</p>
                      <p className="text-xs text-mnac-textSecondary/70 mt-0.5">{art.year}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Quitar ${art.title} del borrador`}
                      onClick={() => onToggleSave(art.id)}
                      className="text-mnac-textSecondary hover:text-mnac-accent self-start p-1 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="bg-black/40 p-3 rounded-xl border border-white/10 focus-within:border-mnac-accent transition-colors">
                    <div className="flex items-center gap-2 text-mnac-accent mb-1.5 font-bold uppercase text-[10px] tracking-wider">
                      <FileText size={11} /> Notas pedagógicas
                    </div>
                    <textarea
                      aria-label={`Nota pedagógica para ${art.title}`}
                      value={notesById[art.id] || ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [art.id]: e.target.value }))
                      }
                      placeholder="Añadir pauta o pregunta para el aula..."
                      rows={2}
                      className="w-full bg-transparent text-xs text-white placeholder-mnac-textSecondary/50 focus:outline-none resize-none leading-relaxed"
                    />
                  </div>
                </div>
              ))}

              <Link
                to="/collection"
                className="border-2 border-dashed border-white/15 rounded-2xl flex flex-col items-center justify-center p-8 text-mnac-textSecondary hover:border-mnac-accent hover:text-mnac-accent transition-colors bg-transparent min-h-[180px]"
              >
                <Plus size={32} className="mb-2" />
                <span className="text-xs font-bold uppercase tracking-widest">
                  Añadir más obras
                </span>
              </Link>
            </div>
          ) : (
            <div
              data-hc-surface
              className="bg-mnac-surface border border-dashed border-white/15 p-12 text-center rounded-3xl"
            >
              <BookOpen size={48} className="mx-auto text-mnac-textSecondary mb-4" />
              <h3 className="font-serif text-2xl text-white mb-2">Tu borrador está vacío</h3>
              <p className="text-mnac-textSecondary mb-6 font-light max-w-lg mx-auto">
                Navega por el catálogo de la colección y guarda obras para armar tu próxima sesión didáctica.
              </p>
              <Link
                to="/collection"
                className="inline-block bg-mnac-accent text-white rounded-full px-6 py-3 font-bold uppercase tracking-widest text-xs hover:opacity-90 transition-opacity"
              >
                Ir a la Colección
              </Link>
            </div>
          )}
        </section>

        {/* SECCIÓN 2: BIBLIOTECA */}
        <section className="animate-slide-up">
          <h2 className="text-2xl font-serif text-white mb-8 flex items-center gap-3">
            <BookOpen size={24} className="text-mnac-accent" />
            Biblioteca de Clases
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {collections.map((collection) => (
              <div
                key={collection.id}
                data-hc-surface
                className="group bg-mnac-surface rounded-3xl overflow-hidden border border-white/10 hover:border-white/25 transition-all duration-300"
              >
                <div className="h-48 overflow-hidden relative bg-black">
                  <img
                    src={collection.coverImage}
                    alt={collection.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-85 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <span className="bg-mnac-accent px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-2 inline-block">
                      {collection.subject}
                    </span>
                    <h3 className="font-serif text-2xl leading-tight">{collection.title}</h3>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-mnac-textSecondary font-bold uppercase tracking-widest">
                        Nivel
                      </span>
                      <span className="text-sm font-medium text-white">{collection.level}</span>
                    </div>
                    <div className="w-px h-8 bg-white/10" />
                    <div className="flex flex-col">
                      <span className="text-[10px] text-mnac-textSecondary font-bold uppercase tracking-widest">
                        Obras
                      </span>
                      <span className="text-sm font-medium text-white">
                        {collection.artworkCount} piezas
                      </span>
                    </div>
                    <div className="w-px h-8 bg-white/10" />
                    <div className="flex flex-col">
                      <span className="text-[10px] text-mnac-textSecondary font-bold uppercase tracking-widest">
                        Fecha
                      </span>
                      <span className="text-sm font-medium text-white">{collection.date}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleShareCollection(collection)}
                      className="flex-1 min-h-[40px] rounded-full py-2 text-xs font-bold uppercase tracking-widest text-mnac-textSecondary hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center gap-2"
                    >
                      {copiedId === collection.id ? (
                        <>
                          <Check size={14} className="text-emerald-400" /> Copiado
                        </>
                      ) : (
                        <>
                          <Share2 size={14} /> Compartir
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportCollectionPdf(collection)}
                      className="flex-1 min-h-[40px] rounded-full py-2 text-xs font-bold uppercase tracking-widest text-mnac-textSecondary hover:text-mnac-accent hover:bg-mnac-accent/10 transition-colors flex items-center justify-center gap-2"
                    >
                      <Download size={14} /> PDF
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Footer role="teacher" />
    </div>
  );
};

export default TeacherCollectionsPage;
