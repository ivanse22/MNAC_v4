import React, { useState } from 'react';
import { UserRole } from '../types';
import {
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  MapPin,
  Clock,
  Mail,
  ArrowRight,
  Check
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { hapticService } from '../services/hapticService';

interface FooterProps {
  role: UserRole;
}

const Footer: React.FC<FooterProps> = ({ role }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    hapticService.success();
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-black text-white border-t border-white/10 pt-16 pb-8 snap-start">
      <div className="max-w-[1920px] mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-8 mb-16">
          {/* COLUMNA 1: IDENTIDAD */}
          <div className="space-y-6">
            <Link to="/" className="block">
              <span className="font-sans font-black text-3xl tracking-tighter">MNAC</span>
            </Link>
            <div className="space-y-4 text-sm text-gray-400 font-light">
              <div className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 text-mnac-accent shrink-0" />
                <p>
                  Palau Nacional, Parc de Montjuïc
                  <br />
                  08038 Barcelona
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Clock size={18} className="mt-0.5 text-mnac-accent shrink-0" />
                <p>
                  Mar – Sáb: 10h – 18h
                  <br />
                  Dom y Festivos: 10h – 15h
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Mail size={18} className="text-mnac-accent shrink-0" />
                <a href="mailto:info@mnac.cat" className="hover:text-white transition-colors">
                  info@mnac.cat
                </a>
              </div>
            </div>
          </div>

          {/* COLUMNA 2: CONTENIDO ESPECÍFICO (ROL) */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-mnac-gold mb-6">
              {role === 'teacher' ? 'Área Educativa' : 'Guías & Recorridos'}
            </h4>
            <ul className="space-y-3 text-sm text-gray-300 font-light">
              {role === 'teacher' ? (
                <>
                  <li>
                    <Link to="/collections" className="hover:text-white hover:pl-2 transition-all">
                      Mis Colecciones Didácticas
                    </Link>
                  </li>
                  <li>
                    <Link to="/network" className="hover:text-white hover:pl-2 transition-all">
                      Red Docente MNAC
                    </Link>
                  </li>
                  <li>
                    <Link to="/tours" className="hover:text-white hover:pl-2 transition-all">
                      Itinerarios Curatoriales
                    </Link>
                  </li>
                  <li>
                    <Link to="/visit" className="hover:text-white hover:pl-2 transition-all">
                      Reservas y Horarios
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/visit/accessibility"
                      className="hover:text-white hover:pl-2 transition-all"
                    >
                      Accesibilidad Escolar
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/tours" className="hover:text-white hover:pl-2 transition-all">
                      Itinerarios & Audioguías
                    </Link>
                  </li>
                  <li>
                    <Link to="/collection" className="hover:text-white hover:pl-2 transition-all">
                      Obras Imprescindibles
                    </Link>
                  </li>
                  <li>
                    <Link to="/visit/map" className="hover:text-white hover:pl-2 transition-all">
                      Mapa del Museo
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/collection/ai-search"
                      className="hover:text-white hover:pl-2 transition-all"
                    >
                      Asistente Palau IA
                    </Link>
                  </li>
                  <li>
                    <Link to="/tickets" className="hover:text-white hover:pl-2 transition-all">
                      Entradas Online
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* COLUMNA 3: EXPLORAR */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-6">
              Museo
            </h4>
            <ul className="space-y-3 text-sm text-gray-300 font-light">
              <li>
                <Link to="/collection" className="hover:text-white hover:pl-2 transition-all">
                  La Colección
                </Link>
              </li>
              <li>
                <Link to="/visit" className="hover:text-white hover:pl-2 transition-all">
                  Planificar Visita
                </Link>
              </li>
              <li>
                <Link to="/tours/timeline" className="hover:text-white hover:pl-2 transition-all">
                  Línea de Tiempo
                </Link>
              </li>
              <li>
                <Link to="/tours/authors" className="hover:text-white hover:pl-2 transition-all">
                  Autores
                </Link>
              </li>
              <li>
                <Link
                  to="/visit/accessibility"
                  className="hover:text-white hover:pl-2 transition-all"
                >
                  Accesibilidad Universal
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMNA 4: NEWSLETTER */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-6">
              Mantente al día
            </h4>
            <p className="text-gray-400 text-xs mb-4 leading-relaxed">
              Recibe las últimas noticias de exposiciones y actividades{' '}
              {role === 'teacher' ? 'educativas' : 'culturales'}.
            </p>
            {subscribed ? (
              <div className="mb-8 py-2.5 px-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <Check size={14} /> Suscripción confirmada al boletín del MNAC
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="flex border-b border-gray-700 pb-2 mb-8 group focus-within:border-mnac-accent transition-colors"
              >
                <input
                  type="email"
                  required
                  aria-label="Correo electrónico para boletín del museo"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Tu email"
                  className="bg-transparent border-none outline-none text-white w-full placeholder-gray-500 text-sm"
                />
                <button
                  type="submit"
                  aria-label="Suscribirse al boletín"
                  className="text-gray-400 group-focus-within:text-white hover:text-mnac-accent transition-colors px-1"
                >
                  <ArrowRight size={16} />
                </button>
              </form>
            )}

            <div className="flex gap-3">
              <a
                href="https://www.instagram.com/museunacional/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram oficial del MNAC"
                className="w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center text-gray-400 hover:bg-white hover:text-black hover:border-white transition-all"
              >
                <Instagram size={14} />
              </a>
              <a
                href="https://x.com/MuseuNac_Cat"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X oficial del MNAC"
                className="w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center text-gray-400 hover:bg-white hover:text-black hover:border-white transition-all"
              >
                <Twitter size={14} />
              </a>
              <a
                href="https://www.facebook.com/MuseuNacionalArtCatalunya"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook oficial del MNAC"
                className="w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center text-gray-400 hover:bg-white hover:text-black hover:border-white transition-all"
              >
                <Facebook size={14} />
              </a>
              <a
                href="https://www.youtube.com/@MuseuNacional"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Canal de YouTube oficial del MNAC"
                className="w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center text-gray-400 hover:bg-white hover:text-black hover:border-white transition-all"
              >
                <Youtube size={14} />
              </a>
            </div>
          </div>
        </div>

        {/* BOTTOM BAR */}
        <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] text-gray-500 uppercase tracking-wider font-medium">
          <div className="flex gap-6">
            <a
              href="https://www.museunacional.cat/es/aviso-legal"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300"
            >
              Aviso Legal
            </a>
            <a
              href="https://www.museunacional.cat/es/politica-de-privacidad"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300"
            >
              Política de Privacidad
            </a>
            <Link to="/visit/accessibility" className="hover:text-gray-300">
              Declaración de Accesibilidad
            </Link>
          </div>
          <p>© {new Date().getFullYear()} Museu Nacional d'Art de Catalunya</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
