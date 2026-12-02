import React, { useState, useLayoutEffect, useRef } from 'react';
import { UserRole } from '../types';
import {
  Ticket,
  GraduationCap,
  Briefcase,
  ArrowRight,
  User,
  Lock,
  Loader2,
  ChevronLeft,
  Play,
  Sparkles
} from 'lucide-react';
import {
  gsap,
  prefersReducedMotion,
  pressSquash,
  releaseRebound
} from '../lib/gsapMotion';
import { hapticService } from '../services/hapticService';

interface WelcomePageProps {
  onSelectRole: (role: UserRole) => void;
  onReplayOverture?: () => void;
  isOverturePlaying?: boolean;
}

const WelcomePage: React.FC<WelcomePageProps> = ({
  onSelectRole,
  onReplayOverture,
  isOverturePlaying = false
}) => {
  const [loginMode, setLoginMode] = useState<'student' | 'teacher' | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const staggerGroupRef = useRef<HTMLDivElement | null>(null);

  // Coreografía de entrada sincronizada cuando se levanta el telón de la obertura
  useLayoutEffect(() => {
    if (isOverturePlaying || prefersReducedMotion() || !stageRef.current) return;

    const ctx = gsap.context(() => {
      if (bgImgRef.current) {
        gsap.fromTo(
          bgImgRef.current,
          { scale: 1.12, opacity: 0.14 },
          { scale: 1.04, opacity: 0.34, duration: 1.4, ease: 'power3.out' }
        );
      }

      if (staggerGroupRef.current) {
        gsap.fromTo(
          staggerGroupRef.current.children,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.68,
            stagger: 0.065,
            ease: 'expo.out'
          }
        );
      }
    }, stageRef);

    return () => ctx.revert();
  }, [isOverturePlaying]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || !bgImgRef.current || e.pointerType === 'touch') return;
    const xNorm = (e.clientX / window.innerWidth - 0.5) * -14;
    const yNorm = (e.clientY / window.innerHeight - 0.5) * -10;
    gsap.to(bgImgRef.current, {
      x: xNorm,
      y: yNorm,
      duration: 0.9,
      ease: 'power2.out',
      overwrite: 'auto'
    });
  };

  const handleVisitor = () => {
    hapticService.medium();
    setIsLoading(true);
    window.setTimeout(() => onSelectRole('visitor'), 420);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    hapticService.medium();
    setIsLoading(true);
    window.setTimeout(() => onSelectRole(loginMode || 'student'), 520);
  };

  const handleQuickDemoAccess = () => {
    if (!loginMode) return;
    hapticService.medium();
    setIsLoading(true);
    window.setTimeout(() => onSelectRole(loginMode), 380);
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      className="relative min-h-[100dvh] w-full bg-[#161615] text-mnac-secondary overflow-hidden flex flex-col justify-between font-sans"
    >
      {/* ATMÓSFERA ARQUITECTÓNICA DEL PALAU NACIONAL CON PARALLAX SUTIL */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#161615]">
        <img
          ref={bgImgRef}
          src="/edifici.webp"
          alt=""
          style={{ objectPosition: '50% 34%' }}
          className="w-full h-full object-cover opacity-[0.34] scale-[1.04] grayscale contrast-[1.18] brightness-[0.78] will-change-transform"
        />
        {/* Degradado editorial que funde el cielo superior y la base hacia negro cálido */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #161615 0%, rgba(22,22,21,0.78) 20%, rgba(22,22,21,0.48) 46%, rgba(22,22,21,0.86) 78%, #161615 100%)'
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(22,22,21,0.12) 0%, rgba(22,22,21,0.72) 68%, #161615 100%)'
          }}
        />
        {/* Ejes arquitectónicos verticales muy sutiles */}
        <div className="hidden md:block absolute inset-y-0 left-12 w-px bg-white/[0.04]" />
        <div className="hidden md:block absolute inset-y-0 right-12 w-px bg-white/[0.04]" />
      </div>

      {/* BARRA SUPERIOR: IDENTIDAD & REPETIR OBERTURA */}
      <header className="relative z-10 pt-safe px-6 md:px-14 pt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-display font-extrabold text-xl tracking-tighter text-white">
            MNAC
          </span>
          <span className="h-3.5 w-px bg-white/20" />
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-mnac-secondary/70">
            Palau Nacional · Barcelona
          </span>
        </div>

        {onReplayOverture && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              hapticService.light();
              onReplayOverture();
            }}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/12 hover:border-mnac-accent/70 text-[10px] font-bold uppercase tracking-[0.18em] text-mnac-secondary hover:text-white active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Play size={10} fill="currentColor" className="text-mnac-accent" />
            <span>Obertura</span>
          </button>
        )}
      </header>

      {/* CONTENIDO CENTRAL */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 py-8">
        <div ref={staggerGroupRef} className="w-full max-w-[460px]">
          {!loginMode ? (
            <>
              {/* TITULAR EDITORIAL */}
              <div className="text-center mb-8 sm:mb-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/12 mb-5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-mnac-secondary/85">
                    Salas P0 & P1 · Audioguía Neuronal
                  </span>
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-[3.5rem] leading-[1.04] tracking-tight text-white mb-3">
                  <span className="font-serif italic font-normal block text-[#EAE6DC]">
                    Mil años de arte,
                  </span>
                  <span className="font-display font-semibold">en tu propia voz.</span>
                </h1>

                <p
                  data-easy-prose
                  className="text-mnac-textSecondary text-sm sm:text-base font-light leading-relaxed max-w-sm mx-auto"
                >
                  Elige tu modalidad de visita para personalizar recorridos, planos y herramientas de sala.
                </p>
              </div>

              {/* TARJETA PRINCIPAL DE PASE: VISITANTE */}
              <button
                type="button"
                disabled={isLoading}
                onPointerDown={(e) => pressSquash(e.currentTarget)}
                onPointerUp={(e) => releaseRebound(e.currentTarget)}
                onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                onClick={handleVisitor}
                className="w-full text-left rounded-3xl p-5 sm:p-6 bg-mnac-accent text-white shadow-[0_20px_50px_rgba(241,74,50,0.28)] border border-white/15 hover:brightness-105 transition-all group mb-4 will-change-transform"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-black/20 border border-white/15 flex items-center justify-center shrink-0">
                      <Ticket size={22} />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-mono uppercase tracking-[0.22em] text-white/85 mb-0.5">
                        Entrada General · Sin registro
                      </span>
                      <span className="block font-display font-bold text-xl sm:text-2xl leading-tight">
                        Entrar como Visitante
                      </span>
                    </div>
                  </div>

                  <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0 group-hover:translate-x-1 transition-transform">
                    {isLoading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <ArrowRight size={18} />
                    )}
                  </div>
                </div>
              </button>

              {/* SEPARADOR COMUNIDAD EDUCATIVA */}
              <div className="py-3 flex items-center gap-3">
                <div className="h-px bg-white/10 flex-1" />
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-mnac-textSecondary">
                  Comunidad Educativa
                </span>
                <div className="h-px bg-white/10 flex-1" />
              </div>

              {/* TARJETAS DUALES: ESTUDIANTE & DOCENTE */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.light();
                    setLoginMode('student');
                  }}
                  data-hc-surface
                  className="rounded-2xl p-4 sm:p-5 bg-mnac-surface/85 backdrop-blur-md border border-white/10 hover:border-white/30 text-left transition-colors group will-change-transform"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-mnac-secondary group-hover:text-mnac-accent transition-colors mb-3">
                    <GraduationCap size={19} />
                  </div>
                  <span className="block font-sans font-bold text-base text-white">
                    Estudiante
                  </span>
                  <span className="block text-xs text-mnac-textSecondary mt-0.5 leading-snug">
                    Cuaderno, notas y retos
                  </span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => pressSquash(e.currentTarget)}
                  onPointerUp={(e) => releaseRebound(e.currentTarget)}
                  onPointerLeave={(e) => releaseRebound(e.currentTarget)}
                  onClick={() => {
                    hapticService.light();
                    setLoginMode('teacher');
                  }}
                  data-hc-surface
                  className="rounded-2xl p-4 sm:p-5 bg-mnac-surface/85 backdrop-blur-md border border-white/10 hover:border-white/30 text-left transition-colors group will-change-transform"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-mnac-secondary group-hover:text-mnac-accent transition-colors mb-3">
                    <Briefcase size={19} />
                  </div>
                  <span className="block font-sans font-bold text-base text-white">
                    Docente
                  </span>
                  <span className="block text-xs text-mnac-textSecondary mt-0.5 leading-snug">
                    Guías didácticas y aula
                  </span>
                </button>
              </div>
            </>
          ) : (
            /* FORMULARIO DE ACCESO EDUCATIVO */
            <div
              data-hc-surface
              className="rounded-3xl bg-mnac-surface/90 backdrop-blur-xl border border-white/12 p-6 sm:p-8 shadow-2xl animate-modal-in"
            >
              <button
                type="button"
                onClick={() => {
                  hapticService.light();
                  setLoginMode(null);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-mnac-textSecondary mb-6 hover:text-white transition-colors"
              >
                <ChevronLeft size={16} /> Volver a perfiles
              </button>

              <div className="mb-6">
                <span className="block text-[10px] font-mono uppercase tracking-[0.22em] text-mnac-accent mb-1">
                  {loginMode === 'teacher' ? 'Acreditación Docente' : 'Espacio de Aprendizaje'}
                </span>
                <h2 className="font-serif italic text-3xl text-white mb-1.5">
                  {loginMode === 'teacher' ? 'Área Docente' : 'Zona Estudiante'}
                </h2>
                <p className="text-mnac-textSecondary text-sm font-light">
                  Accede con tus credenciales o explora directamente con el perfil de demostración.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="mnac-login-email"
                    className="block text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary ml-1"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <input
                      id="mnac-login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-black/45 border border-white/15 rounded-2xl p-3.5 pl-10 text-sm text-white focus:outline-none focus:border-mnac-accent transition-colors placeholder-mnac-textSecondary/40"
                      placeholder="usuario@mnac.cat"
                    />
                    <User
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mnac-textSecondary"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="mnac-login-password"
                    className="block text-[10px] font-bold uppercase tracking-widest text-mnac-textSecondary ml-1"
                  >
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="mnac-login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-black/45 border border-white/15 rounded-2xl p-3.5 pl-10 text-sm text-white focus:outline-none focus:border-mnac-accent transition-colors placeholder-mnac-textSecondary/40"
                      placeholder="••••••••"
                    />
                    <Lock
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mnac-textSecondary"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-mnac-accent text-white font-bold uppercase tracking-widest text-xs py-4 rounded-full mt-2 hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg"
                >
                  {isLoading ? <Loader2 size={16} className="animate-spin" /> : 'Iniciar Sesión'}
                </button>
              </form>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleQuickDemoAccess}
                className="w-full mt-3 py-3 rounded-full border border-white/15 text-xs font-semibold text-mnac-secondary hover:text-white hover:border-white/35 transition-colors flex items-center justify-center gap-2"
              >
                <Sparkles size={13} className="text-mnac-accent" />
                <span>Entrar en modo demostración</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* PIE DISCRETO */}
      <footer className="relative z-10 pb-safe px-6 py-5 text-center">
        <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-mnac-secondary/35">
          Museu Nacional d&apos;Art de Catalunya · © {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
};

export default WelcomePage;
