import React, { useEffect, useLayoutEffect, useState, useRef, Suspense, lazy } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Clock,
  MapPin,
  QrCode,
  Headphones,
  Sparkles,
  Search,
  Compass,
  Download,
  X
} from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { UserRole } from '../types';
import Footer from '../components/Footer';
import { useHomeContent } from '../hooks/useHomeContent';
import OptimizedImage from '../components/OptimizedImage';
import { IMAGES } from '../data/images';
import { ARTWORKS_DATA } from '../data/artworks';
import { hapticService } from '../services/hapticService';
const QRScannerModal = lazy(() => import('../components/QRScannerModal'));
import {
  gsap,
  ScrollTrigger,
  prefersReducedMotion,
  pressSquash,
  releaseRebound,
  useMagneticHover,
  captureSharedArtworkOrigin
} from '../lib/gsapMotion';

interface HomePageProps {
  role: UserRole;
  onSetScrolled: (scrolled: boolean) => void;
  onSetHeaderVisible: (visible: boolean) => void;
}

const FEATURED_SECTIONS = [
  {
    id: 1,
    titleItalic: 'Romanesque',
    titleNormal: 'Masterpieces',
    count: 292,
    image: IMAGES.artworks.pantocrator,
    link: '/tours?filter=Románico',
    desc: 'La colección de pintura mural románica más importante del mundo.'
  },
  {
    id: 2,
    titleItalic: 'Modernisme',
    titleNormal: '& Avant-Garde',
    count: 1284,
    image: IMAGES.artworks.jovenDecadente,
    link: '/tours?filter=Modernismo',
    desc: 'De Gaudí a Picasso. La eclosión del arte moderno en Barcelona.'
  },
  {
    id: 3,
    titleItalic: 'Gothic',
    titleNormal: 'Splendor',
    count: 540,
    image: IMAGES.artworks.consagracionAgustin,
    link: '/tours?filter=Gótico',
    desc: 'Retablos monumentales y pintura sobre tabla de la Corona de Aragón.'
  },
  {
    id: 4,
    titleItalic: 'Renaissance',
    titleNormal: '& Baroque',
    count: 418,
    image: IMAGES.artworks.sanPedroPablo,
    link: '/tours?filter=Renacimiento',
    desc: 'El Greco, Velázquez y Zurbarán en diálogo con la pintura europea.'
  }
];

const QUICK_ACTIONS = [
  { label: 'Escanear', icon: QrCode, to: '/tours', accent: true },
  { label: 'Mapa', icon: MapPin, to: '/visit/map', accent: false },
  { label: 'Audioguías', icon: Headphones, to: '/tours', accent: false },
  { label: 'Palau IA', icon: Sparkles, to: '/collection/ai-search', accent: false }
];

const HomePage: React.FC<HomePageProps> = ({ role, onSetScrolled, onSetHeaderVisible }) => {
  if (!role) return <Navigate to="/" replace />;

  const { content } = useHomeContent(role);
  const { hash } = useLocation();
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showPwaBanner, setShowPwaBanner] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroBgRef = useRef<HTMLDivElement | null>(null);
  const heroContentRef = useRef<HTMLDivElement | null>(null);
  const desktopCtaRef = useRef<HTMLAnchorElement | null>(null);

  useMagneticHover(desktopCtaRef, 0.3);

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    onSetScrolled(false);
    onSetHeaderVisible(true);
    const handleScroll = () => onSetScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
      setShowPwaBanner(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // Coreografía Editorial GSAP + ScrollTrigger (#5)
  useLayoutEffect(() => {
    if (!pageRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // 1. Entrada por máscara del Hero
      const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      heroTl
        .fromTo(
          '[data-hero-badge]',
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.5 }
        )
        .fromTo(
          '[data-hero-line]',
          { yPercent: 112 },
          { yPercent: 0, duration: 0.85, stagger: 0.09 },
          '-=0.32'
        )
        .fromTo(
          '[data-hero-meta]',
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55 },
          '-=0.45'
        );

      // 2. Parallax multi-plano del Hero vinculado al scroll
      if (heroSectionRef.current && heroBgRef.current && heroContentRef.current) {
        gsap.fromTo(
          heroBgRef.current,
          { scale: 1.04, yPercent: 0, opacity: 0.72 },
          {
            scale: 1.15,
            yPercent: 18,
            opacity: 0.25,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.5
            }
          }
        );

        gsap.to(heroContentRef.current, {
          y: -30,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5
          }
        });
      }

      // 3. Acciones rápidas y tarjeta de visita
      gsap.fromTo(
        '[data-quick-action]',
        { y: 16, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.48,
          stagger: 0.05,
          delay: 0.18,
          ease: 'power3.out'
        }
      );

      // 4. Revelado ScrollTrigger de Colecciones Destacadas + contador numérico vivo
      gsap.fromTo(
        '[data-featured-heading]',
        { yPercent: 100, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '[data-featured-section]',
            start: 'top 86%',
            once: true
          }
        }
      );

      gsap.fromTo(
        '[data-featured-card]',
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.68,
          stagger: 0.09,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '[data-featured-section]',
            start: 'top 82%',
            once: true
          }
        }
      );

      gsap.utils.toArray<HTMLElement>('[data-count-target]').forEach((el) => {
        const target = Number(el.getAttribute('data-count-target') || 0);
        const counter = { val: 0 };
        gsap.to(counter, {
          val: target,
          duration: 1.15,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true
          },
          onUpdate: () => {
            el.textContent = `${Math.round(counter.val)} Obras`;
          }
        });
      });

      // 5. Carrusel "Para ti hoy" y cierre de Exposiciones
      gsap.fromTo(
        '[data-foryou-card]',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '[data-foryou-section]',
            start: 'top 86%',
            once: true
          }
        }
      );

      gsap.fromTo(
        '[data-exhibitions-banner]',
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '[data-exhibitions-banner]',
            start: 'top 88%',
            once: true
          }
        }
      );

      ScrollTrigger.refresh();
    }, pageRef);

    return () => ctx.revert();
  }, [role]);

  const handleInstallPwa = async () => {
    hapticService.light();
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setShowPwaBanner(false);
  };

  const quickArtworks = ARTWORKS_DATA.slice(0, 5);

  return (
    <div
      ref={pageRef}
      className="w-full bg-mnac-bg min-h-screen flex flex-col text-mnac-textPrimary pb-24 md:pb-0"
    >
      {/* HERO SECTION CON PARALLAX SCROLLTRIGGER Y REVELADO POR MÁSCARA */}
      <section
        ref={heroSectionRef}
        className="relative w-full h-[65vh] md:h-[85vh] flex flex-col justify-end p-5 sm:p-6 md:p-12 overflow-hidden"
      >
        <div ref={heroBgRef} className="absolute inset-0 z-0 will-change-transform">
          <OptimizedImage
            src={content.hero.backgroundImage}
            alt="MNAC Hero"
            priority={true}
            aspectRatio="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-mnac-bg via-mnac-bg/35 to-transparent" />
        </div>

        <div
          ref={heroContentRef}
          className="relative z-10 max-w-[1920px] w-full mx-auto will-change-transform"
        >
          <div className="flex flex-col md:flex-row md:justify-between md:items-end border-b border-mnac-divider pb-6 md:pb-8 gap-5">
            <div>
              <div
                data-hero-badge
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 mb-3"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mnac-textPrimary">
                  Museu Nacional · Abierto hoy
                </span>
              </div>

              <h1 className="text-[2.25rem] sm:text-5xl md:text-8xl font-serif italic leading-[1.04] tracking-tight">
                <span className="block overflow-hidden pb-1">
                  <span data-hero-line className="block will-change-transform">
                    {content.hero.titleItalic}
                  </span>
                </span>
                <span className="block overflow-hidden md:mt-1">
                  <span
                    data-hero-line
                    className="block font-sans font-light not-italic tracking-tighter will-change-transform"
                  >
                    {content.hero.titleNormal}
                  </span>
                </span>
              </h1>
            </div>

            {/* Mobile Primary CTA */}
            <Link
              to={content.hero.linkPrimary}
              onPointerDown={(e) => pressSquash(e.currentTarget)}
              onPointerUp={(e) => releaseRebound(e.currentTarget)}
              onPointerLeave={(e) => releaseRebound(e.currentTarget)}
              onClick={() => hapticService.light()}
              className="md:hidden inline-flex items-center justify-between w-full px-5 py-3.5 rounded-full bg-mnac-accent text-white font-bold text-xs uppercase tracking-[0.2em] shadow-[0_8px_24px_rgba(241,74,50,0.35)] will-change-transform"
            >
              <span>Explorar Colección</span>
              <ArrowRight size={18} />
            </Link>

            {/* Desktop Magnetic Floating Action Button */}
            <Link
              ref={desktopCtaRef}
              to={content.hero.linkPrimary}
              onPointerDown={(e) => pressSquash(e.currentTarget)}
              onPointerUp={(e) => releaseRebound(e.currentTarget)}
              onPointerLeave={(e) => releaseRebound(e.currentTarget)}
              onClick={() => hapticService.light()}
              className="hidden md:flex group items-center justify-center w-20 h-20 rounded-full bg-mnac-accent text-white shadow-[0_12px_28px_rgba(0,0,0,0.45)] will-change-transform"
            >
              <ArrowRight
                size={32}
                className="-rotate-45 group-hover:rotate-0 transition-transform duration-300"
              />
            </Link>
          </div>

          <div
            data-hero-meta
            className="flex justify-between items-center pt-4 md:pt-6 text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary tabular-nums"
          >
            <span className="flex items-center gap-1.5">
              <Clock size={12} /> 10:00 – 18:00h
            </span>
            <Link
              to="/visit"
              onClick={() => hapticService.light()}
              className="hover:text-white active:scale-95 transition-all flex items-center gap-1.5"
            >
              Planificar Visita <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </section>

      {/* QUICK SEARCH & QUICK ACTIONS */}
      <section className="px-5 sm:px-6 md:px-12 pt-6 pb-4 max-w-[1920px] mx-auto w-full space-y-5">
        <Link
          to="/collection/ai-search"
          onPointerDown={(e) => pressSquash(e.currentTarget)}
          onPointerUp={(e) => releaseRebound(e.currentTarget)}
          onPointerLeave={(e) => releaseRebound(e.currentTarget)}
          onClick={() => hapticService.light()}
          className="flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl bg-mnac-surface border border-white/10 hover:border-white/25 text-mnac-textSecondary transition-colors will-change-transform"
        >
          <Search size={18} className="text-mnac-accent shrink-0" />
          <span className="text-xs sm:text-sm truncate">
            Buscar obras, artistas o preguntar a Palau IA...
          </span>
        </Link>

        <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            if (action.label === 'Escanear') {
              return (
                <button
                  key={action.label}
                  type="button"
                  data-quick-action
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.light();
                    setIsScannerOpen(true);
                  }}
                  className="flex flex-col items-center justify-center gap-2 py-3.5 px-2 rounded-2xl border bg-mnac-accent/15 border-mnac-accent/40 text-white will-change-transform"
                >
                  <Icon size={20} className="text-mnac-accent" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-center leading-tight">
                    {action.label}
                  </span>
                </button>
              );
            }
            return (
              <Link
                key={action.label}
                to={action.to}
                data-quick-action
                onPointerDown={(e) => pressSquash(e.currentTarget)}
                onPointerUp={(e) => releaseRebound(e.currentTarget)}
                onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                onClick={() => hapticService.light()}
                className="flex flex-col items-center justify-center gap-2 py-3.5 px-2 rounded-2xl border bg-mnac-surface border-white/10 text-mnac-textPrimary hover:border-white/25 transition-colors will-change-transform"
              >
                <Icon size={20} className="text-mnac-secondary" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-center leading-tight">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* VISITOR INFO CARD */}
      <section className="px-5 sm:px-6 md:px-12 py-3 max-w-[1920px] mx-auto w-full">
        <Link
          to="/visit"
          onPointerDown={(e) => pressSquash(e.currentTarget)}
          onPointerUp={(e) => releaseRebound(e.currentTarget)}
          onPointerLeave={(e) => releaseRebound(e.currentTarget)}
          onClick={() => hapticService.light()}
          className="flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-mnac-surface border border-white/10 hover:border-white/25 transition-colors will-change-transform"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-mnac-accent/15 border border-mnac-accent/30 flex items-center justify-center text-mnac-accent shrink-0">
              <Compass size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Prepara tu Visita
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-mnac-secondary font-semibold">
                  Palau Nacional
                </span>
              </div>
              <p className="text-[11px] text-mnac-textSecondary mt-0.5">
                Horarios, accesos, mirador, taquillas y servicios del museo
              </p>
            </div>
          </div>
          <ArrowRight size={16} className="text-mnac-textSecondary shrink-0" />
        </Link>
      </section>

      {/* FEATURED SECTIONS CON SCROLLTRIGGER & CONTADORES EN VIVO */}
      <section data-featured-section className="py-8 max-w-[1920px] mx-auto w-full">
        <div className="px-5 sm:px-6 md:px-12 flex items-center justify-between mb-5">
          <div className="overflow-hidden pb-1">
            <h2
              data-featured-heading
              className="text-2xl md:text-3xl font-serif italic text-white tracking-tight will-change-transform"
            >
              Imprescindibles
            </h2>
          </div>
          <Link
            to="/tours"
            onClick={() => hapticService.light()}
            className="text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary hover:text-white flex items-center gap-1"
          >
            Ver todo <ArrowRight size={12} />
          </Link>
        </div>

        <div className="flex md:grid md:grid-cols-2 gap-5 md:gap-10 overflow-x-auto snap-x snap-mandatory no-scrollbar px-5 sm:px-6 md:px-12 pb-2">
          {FEATURED_SECTIONS.map((section) => (
            <Link
              to={section.link}
              key={section.id}
              data-featured-card
              onPointerDown={(e) => pressSquash(e.currentTarget)}
              onPointerUp={(e) => releaseRebound(e.currentTarget)}
              onPointerLeave={(e) => releaseRebound(e.currentTarget)}
              onClick={() => hapticService.light()}
              className="group block relative shrink-0 w-[82vw] sm:w-[68vw] md:w-auto snap-start rounded-2xl overflow-hidden bg-mnac-surface border border-white/10 hover:border-white/25 transition-colors will-change-transform"
            >
              <div className="aspect-[4/3] md:aspect-[16/10] overflow-hidden relative">
                <OptimizedImage
                  src={section.image}
                  alt={section.titleNormal}
                  aspectRatio="h-full w-full"
                  className="group-hover:scale-105 transition-transform duration-700 ease-out opacity-85 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-mnac-surface via-transparent to-transparent" />
                <div className="absolute bottom-4 right-4 w-11 h-11 rounded-full bg-mnac-accent text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200">
                  <Play size={18} fill="currentColor" />
                </div>
              </div>
              <div className="p-5">
                <span
                  data-count-target={section.count}
                  className="text-mnac-textSecondary font-mono text-[11px] mb-1.5 block font-medium tabular-nums"
                >
                  {section.count} Obras
                </span>
                <h3 className="text-2xl md:text-3xl font-serif italic text-white leading-tight">
                  {section.titleItalic}{' '}
                  <span className="font-sans font-light not-italic">{section.titleNormal}</span>
                </h3>
                <p className="text-mnac-textSecondary text-xs leading-relaxed mt-2 line-clamp-2">
                  {section.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* PARA TI HOY - CONECTADO TAMBIÉN A SHARED-ELEMENT FLIGHT (#2) */}
      <section data-foryou-section className="py-6 max-w-[1920px] mx-auto w-full">
        <div className="px-5 sm:px-6 md:px-12 flex items-center justify-between mb-5">
          <h2 className="text-2xl md:text-3xl font-serif italic text-white tracking-tight">
            Para ti hoy
          </h2>
          <Link
            to="/collection"
            onClick={() => hapticService.light()}
            className="text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary hover:text-white flex items-center gap-1"
          >
            Catálogo <ArrowRight size={12} />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar px-5 sm:px-6 md:px-12 pb-2">
          {quickArtworks.map((art) => (
            <Link
              key={art.id}
              to={`/artwork/${art.id}`}
              data-foryou-card
              onPointerDown={(e) => pressSquash(e.currentTarget)}
              onPointerUp={(e) => releaseRebound(e.currentTarget)}
              onPointerLeave={(e) => releaseRebound(e.currentTarget)}
              onClick={(e) => {
                hapticService.light();
                const imgBox = e.currentTarget.querySelector('[data-home-art-img]') as HTMLElement | null;
                captureSharedArtworkOrigin(art.id, imgBox || e.currentTarget, art.imageUrl);
              }}
              className="shrink-0 w-[62vw] sm:w-[42vw] md:w-[240px] snap-start rounded-2xl overflow-hidden bg-mnac-surface border border-white/10 hover:border-white/25 transition-colors will-change-transform"
            >
              <div data-home-art-img className="aspect-[3/4] overflow-hidden relative">
                <OptimizedImage
                  src={art.imageUrl}
                  alt={art.title}
                  aspectRatio="h-full w-full"
                  className="opacity-90"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-white">
                  {art.period}
                </span>
              </div>
              <div className="p-3.5">
                <h4 className="text-sm font-semibold text-white truncate">{art.title}</h4>
                <p className="text-[11px] text-mnac-textSecondary truncate mt-0.5 tabular-nums">
                  {art.artist} · {art.year}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* PWA INSTALL BANNER */}
      {showPwaBanner && (
        <section className="px-5 sm:px-6 md:px-12 py-4 max-w-[1920px] mx-auto w-full">
          <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-mnac-surface border border-mnac-accent/40">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-mnac-accent text-white flex items-center justify-center shrink-0">
                <Download size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">Instalar App MNAC</p>
                <p className="text-[11px] text-mnac-textSecondary truncate">
                  Acceso rápido y modo sin conexión
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleInstallPwa}
                className="px-3.5 py-2 rounded-full bg-mnac-accent text-white text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                Instalar
              </button>
              <button
                onClick={() => setShowPwaBanner(false)}
                aria-label="Cerrar"
                className="p-1.5 text-mnac-textSecondary hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* EXPOSICIONES TEMPORALES */}
      <section
        data-exhibitions-banner
        className="bg-mnac-surface px-6 py-14 md:py-20 text-center mt-6 will-change-transform"
      >
        <h2 className="text-3xl md:text-4xl font-serif italic text-white mb-6 tracking-tight">
          Exposiciones Temporales
        </h2>
        <div className="flex justify-center gap-4">
          <Link
            to="/visit"
            onPointerDown={(e) => pressSquash(e.currentTarget)}
            onPointerUp={(e) => releaseRebound(e.currentTarget)}
            onPointerLeave={(e) => releaseRebound(e.currentTarget)}
            onClick={() => hapticService.light()}
            className="border border-white/20 px-8 py-3 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors will-change-transform"
          >
            Ver Agenda
          </Link>
        </div>
      </section>

      <Footer role={role} />
      {isScannerOpen && (
        <Suspense fallback={null}>
          <QRScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};

export default HomePage;
