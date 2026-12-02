import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../types';
import Footer from '../components/Footer';
import {
  Ear,
  Eye,
  Accessibility,
  Brain,
  Info,
  Dog,
  Mail,
  Phone,
  HeartHandshake,
  Download,
  X,
  CheckCircle2,
  MapPin
} from 'lucide-react';
import { IMAGES } from '../data/images';
import OptimizedImage from '../components/OptimizedImage';
import AccessibilityQuickMenu from '../components/AccessibilityQuickMenu';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { exportAccessibilityGuidePdf } from '../services/printableGuideService';
import { hapticService } from '../services/hapticService';

interface AccessibilityPageProps {
  userRole: UserRole;
}

type ModalTopic = 'lsc' | 'mochila' | null;

const AccessibilityPage: React.FC<AccessibilityPageProps> = ({ userRole }) => {
  const navigate = useNavigate();
  const { setEasyReading } = useAccessibility();
  const [activeModal, setActiveModal] = useState<ModalTopic>(null);

  const handleOpenEasyMap = () => {
    hapticService.medium();
    setEasyReading(true);
    navigate('/visit/map');
  };

  return (
    <div className="min-h-screen bg-mnac-bg text-mnac-textPrimary">
      {/* EDITORIAL HEADER */}
      <div className="pt-32 pb-12 px-6 md:px-12 max-w-[1920px] mx-auto animate-slide-up">
        <div className="flex flex-col lg:flex-row gap-12 items-start">
          <div className="lg:w-2/3">
            <span className="text-mnac-accent text-xs font-bold uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
              <HeartHandshake size={14} /> Compromiso Social
            </span>
            <h1 className="font-serif italic text-5xl md:text-8xl text-white mb-6 leading-[1.1]">
              Accesibilidad Universal
            </h1>
            <p
              data-easy-prose
              className="text-gray-300 leading-relaxed mb-6 text-lg font-light italic max-w-2xl"
            >
              El MNAC trabaja día a día para eliminar barreras físicas, sensoriales y cognitivas. Porque el arte solo tiene sentido si es compartido por todos.
            </p>
          </div>
          <div className="lg:w-1/3 flex lg:justify-end">
            <button
              type="button"
              onClick={() => {
                hapticService.medium();
                exportAccessibilityGuidePdf();
              }}
              className="bg-white text-black rounded-full px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-mnac-accent hover:text-white active:scale-95 transition-all shadow-lg flex items-center gap-3"
            >
              <Download size={16} /> Descargar Guía PDF
            </button>
          </div>
        </div>

        {/* PANEL INTERACTIVO EN VIVO DE ACCESIBILIDAD DIGITAL */}
        <div className="mt-8">
          <AccessibilityQuickMenu variant="embedded" />
        </div>
      </div>

      {/* MAIN CONTENT - DARK SECTIONS */}
      <div className="bg-mnac-bg">
        <div className="max-w-[1920px] mx-auto px-0 md:px-12 py-0 md:py-20">
          {/* FEATURE 1: MOVILIDAD */}
          <div className="flex flex-col md:flex-row border-b border-white/10">
            <div className="flex-1 p-10 md:p-20 bg-mnac-surface flex flex-col justify-center">
              <div className="mb-8 text-white/20">
                <Accessibility size={64} strokeWidth={1} />
              </div>
              <h2 className="font-serif text-4xl md:text-5xl text-white mb-6">
                Movilidad Reducida
              </h2>
              <p data-easy-prose className="text-gray-400 font-light text-lg mb-8 max-w-md">
                Garantizamos el acceso autónomo a todos los espacios. Desde la llegada a Montjuïc hasta la última sala de la colección.
              </p>
              <ul className="space-y-4">
                <li className="flex items-center gap-4 text-sm font-bold uppercase tracking-wider text-gray-300 border-b border-white/5 pb-2">
                  <span className="text-mnac-accent">01</span> Acceso nivel cero
                </li>
                <li className="flex items-center gap-4 text-sm font-bold uppercase tracking-wider text-gray-300 border-b border-white/5 pb-2">
                  <span className="text-mnac-accent">02</span> Préstamo gratuito de sillas de ruedas
                </li>
                <li className="flex items-center gap-4 text-sm font-bold uppercase tracking-wider text-gray-300 border-b border-white/5 pb-2">
                  <span className="text-mnac-accent">03</span> Lavabos y ascensores adaptados
                </li>
              </ul>
            </div>
            <div className="flex-1 min-h-[400px] bg-black relative overflow-hidden group">
              <OptimizedImage
                src={IMAGES.visit.hero}
                alt="Fachada accesible del Palau Nacional"
                className="grayscale opacity-50 group-hover:opacity-100 transition-all duration-1000"
              />
            </div>
          </div>

          {/* FEATURE 2: VISUAL */}
          <div className="flex flex-col md:flex-row-reverse border-b border-white/10">
            <div className="flex-1 p-10 md:p-20 bg-[#0a0a0a] text-white flex flex-col justify-center">
              <div className="mb-8 text-white/20">
                <Eye size={64} strokeWidth={1} />
              </div>
              <h2 className="font-serif text-4xl md:text-5xl text-white mb-6">
                Accesibilidad Visual
              </h2>
              <p data-easy-prose className="text-gray-400 font-light text-lg mb-8 max-w-md">
                Ver con las manos. Escuchar el arte. Disponemos de recursos táctiles en sala y audioguías neuronales integradas.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                  <Dog size={24} className="mb-2 text-mnac-gold" />
                  <span className="text-xs font-bold uppercase text-gray-300">Perros Guía</span>
                </div>
                <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
                  <Info size={24} className="mb-2 text-mnac-gold" />
                  <span className="text-xs font-bold uppercase text-gray-300">Planos Táctiles</span>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-[400px] bg-black relative overflow-hidden group">
              <OptimizedImage
                src={IMAGES.artworks.pantocrator}
                alt="Detalle mural de Sant Climent de Taüll"
                className="opacity-60 grayscale group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-1000"
              />
            </div>
          </div>

          {/* FEATURE 3: AUDITIVA & COGNITIVA */}
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="p-10 md:p-20 bg-mnac-surface border-r border-white/10">
              <Ear size={48} strokeWidth={1} className="text-white/50 mb-6" />
              <h3 className="font-serif text-3xl mb-4 text-white">Auditiva</h3>
              <p data-easy-prose className="text-gray-400 font-light mb-6">
                Bucles magnéticos en mostradores, transcripciones sincronizadas en la app y videoguías en Lengua de Signos (LSC / LSE).
              </p>
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  setActiveModal('lsc');
                }}
                className="text-xs font-bold uppercase tracking-widest text-white border-b border-white pb-1 hover:text-mnac-accent hover:border-mnac-accent transition-colors"
              >
                Consultar Videoguías LSC
              </button>
            </div>
            <div className="p-10 md:p-20 bg-mnac-bg">
              <Brain size={48} strokeWidth={1} className="text-white/50 mb-6" />
              <h3 className="font-serif text-3xl mb-4 text-white">Cognitiva</h3>
              <p data-easy-prose className="text-gray-400 font-light mb-6">
                Modo Lectura Fácil homologado y recorrido espacial simplificado con espacios de calma señalizados.
              </p>
              <button
                type="button"
                onClick={handleOpenEasyMap}
                className="text-xs font-bold uppercase tracking-widest text-white border-b border-white pb-1 hover:text-mnac-accent hover:border-mnac-accent transition-colors"
              >
                Abrir Mapa en Lectura Fácil
              </button>
            </div>
          </div>

          {/* FEATURE HIGHLIGHT: MOCHILA SENSORIAL */}
          <div className="bg-mnac-accent text-white py-24 px-6 md:px-20 text-center relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{ backgroundImage: `url("${IMAGES.tours.stardustTexture}")` }}
            />
            <div className="relative z-10 max-w-3xl mx-auto">
              <span className="bg-white text-mnac-accent px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-6 inline-block">
                Servicio Gratuito en Sala
              </span>
              <h2 className="font-serif italic text-5xl md:text-7xl mb-6">La Mochila Sensorial</h2>
              <p className="text-xl md:text-2xl font-light opacity-95 mb-10 leading-relaxed">
                Un kit de préstamo diseñado para personas con hipersensibilidad sensorial o TEA. Incluye cascos con reducción acústica, gafas con filtro solar y materiales táctiles.
              </p>
              <button
                type="button"
                onClick={() => {
                  hapticService.medium();
                  setActiveModal('mochila');
                }}
                className="bg-black text-white rounded-full px-10 py-5 text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black active:scale-95 transition-all shadow-xl"
              >
                Cómo Solicitar en Taquillas
              </button>
            </div>
          </div>

          {/* CONTACT FOOTER */}
          <div className="py-24 px-6 md:px-20 bg-mnac-surface flex flex-col md:flex-row items-center justify-between gap-12 border-t border-white/10">
            <div className="text-center md:text-left">
              <h2 className="font-serif text-4xl text-white mb-2">
                ¿Necesitas ayuda personalizada?
              </h2>
              <p className="text-gray-400 font-light">
                Nuestro equipo de atención al visitante prepara tu visita a medida.
              </p>
            </div>
            <div className="flex flex-col md:flex-row gap-6 w-full md:w-auto">
              <a
                href="mailto:accessibilitat@mnac.cat"
                className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all min-w-[250px]"
              >
                <div className="bg-white/10 p-3 rounded-full text-white">
                  <Mail size={20} />
                </div>
                <div className="text-left">
                  <span className="block text-[10px] font-bold uppercase text-gray-400">Email</span>
                  <span className="font-serif text-lg text-white">accessibilitat@mnac.cat</span>
                </div>
              </a>
              <a
                href="tel:+34936220360"
                className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all min-w-[250px]"
              >
                <div className="bg-white/10 p-3 rounded-full text-white">
                  <Phone size={20} />
                </div>
                <div className="text-left">
                  <span className="block text-[10px] font-bold uppercase text-gray-400">
                    Teléfono
                  </span>
                  <span className="font-serif text-lg text-white">+34 93 622 03 60</span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL INFORMATIVO DE SERVICIOS EN SALA */}
      {activeModal && (
        <div
          className="fixed inset-0 z-[160] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            data-hc-surface
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-mnac-surface border border-white/15 p-6 sm:p-8 shadow-2xl animate-modal-in"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-mnac-accent mb-1">
                  Atención en Sala · Planta 0
                </span>
                <h3 className="font-serif italic text-2xl sm:text-3xl text-white">
                  {activeModal === 'mochila'
                    ? 'Préstamo de La Mochila Sensorial'
                    : 'Videoguías en Lengua de Signos (LSC / LSE)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Cerrar ventana informativa"
                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            {activeModal === 'mochila' ? (
              <div className="space-y-4 text-sm text-mnac-textPrimary leading-relaxed">
                <p data-easy-prose>
                  Puedes recoger <strong>La Mochila Sensorial</strong> de forma totalmente gratuita presentando un documento de identidad en el mostrador de Información (Vestíbulo Oval).
                </p>
                <ul className="space-y-2.5 bg-black/40 p-4 rounded-2xl border border-white/10">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-mnac-accent shrink-0" />
                    <span>Cascos con atenuación de eco y ruido ambiente (talla adulto e infantil).</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-mnac-accent shrink-0" />
                    <span>Gafas de filtro suave para salas con iluminación intensa.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-mnac-accent shrink-0" />
                    <span>Mapa de zonas de baja carga sensorial y piezas táctiles antiestrés.</span>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="space-y-4 text-sm text-mnac-textPrimary leading-relaxed">
                <p data-easy-prose>
                  Disponemos de tabletas con recorridos signados en <strong>LSC (Llengua de Signes Catalana)</strong> y <strong>LSE</strong> con subtitulado sincronizado para las colecciones de Románico, Gótico y Arte Moderno.
                </p>
                <div className="bg-black/40 p-4 rounded-2xl border border-white/10 flex items-start gap-3">
                  <MapPin size={18} className="text-mnac-accent shrink-0 mt-0.5" />
                  <span>
                    Solicítala sin coste adicional en el mostrador de Audioguías (Planta 0) o activa la <strong>Transcripción en vivo</strong> dentro de cualquier audioguía de esta app.
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  navigate('/visit/map');
                }}
                className="px-5 py-3 rounded-full border border-white/20 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 transition-colors"
              >
                Ver Mostrador en Mapa
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-6 py-3 rounded-full bg-mnac-accent text-white text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer role={userRole} />
    </div>
  );
};

export default AccessibilityPage;
