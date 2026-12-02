import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../lib/gsapMotion';
import { hapticService } from '../services/hapticService';

interface MnacOvertureIntroProps {
  onComplete: () => void;
}

const MASTERWORKS = [
  {
    src: '/artworks/art-0.jpg',
    year: '1123',
    epoch: 'ROMÁNICO · TAÜLL',
    catalog: '01 / 04 · MNAC 015966',
    position: '50% 28%'
  },
  {
    src: '/artworks/art-14.jpg',
    year: '1434',
    epoch: 'GÓTICO · MARTORELL',
    catalog: '02 / 04 · MNAC 064042',
    position: '50% 35%'
  },
  {
    src: '/artworks/art-5.jpg',
    year: '1635',
    epoch: 'BARROCO · ZURBARÁN',
    catalog: '03 / 04 · MNAC 064993',
    position: '50% 50%'
  },
  {
    src: '/artworks/art-1.jpg',
    year: '1899',
    epoch: 'MODERNISMO · CASAS',
    catalog: '04 / 04 · MNAC 010903',
    position: '50% 42%'
  }
];

const LETTERS = ['M', 'N', 'A', 'C'];

/**
 * Obertura Cinematográfica "Palau Nacional — Mil Años de Arte"
 * Coreografía en 3 actos con GSAP puro (0 kB extra):
 *  - Acto I: Trazo arquitectónico SVG de la cúpula del Palau Nacional + odómetro milenario.
 *  - Acto II: Obturador óptico (clip-path) con contra-escala sobre 4 obras maestras locales.
 *  - Acto III: Colapso en horizonte bermellón, esculpido tipográfico M·N·A·C y telón continuo.
 */
const MnacOvertureIntro: React.FC<MnacOvertureIntroProps> = ({ onComplete }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const archGroupRef = useRef<SVGGElement | null>(null);
  const apertureRef = useRef<HTMLDivElement | null>(null);
  const horizonRef = useRef<HTMLDivElement | null>(null);
  const lockupRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const subtitleRef = useRef<HTMLDivElement | null>(null);
  const locationLineRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const yearNodeRef = useRef<HTMLSpanElement | null>(null);
  const epochNodeRef = useRef<HTMLSpanElement | null>(null);
  const catalogNodeRef = useRef<HTMLSpanElement | null>(null);
  const plateRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const completedRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const [assetsReady, setAssetsReady] = useState(false);

  // Precargar y decodificar en memoria las 4 obras locales para evitar cualquier parpadeo
  useEffect(() => {
    let cancelled = false;
    const decodeAll = Promise.all(
      MASTERWORKS.map(
        (item) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.src = item.src;
            if (img.decode) {
              img.decode().then(() => resolve()).catch(() => resolve());
            } else {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            }
          })
      )
    );

    const timeout = window.setTimeout(() => {
      if (!cancelled) setAssetsReady(true);
    }, 240);

    decodeAll.then(() => {
      window.clearTimeout(timeout);
      if (!cancelled) setAssetsReady(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, []);

  const finishWithCurtain = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    tlRef.current?.kill();

    if (!rootRef.current || prefersReducedMotion()) {
      onComplete();
      return;
    }

    gsap.to(rootRef.current, {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: 0.72,
      ease: 'expo.inOut',
      onComplete
    });
  };

  // Permitir saltar con tecla Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hapticService.light();
        finishWithCurtain();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useLayoutEffect(() => {
    if (!assetsReady || !rootRef.current) return;

    // Respeto inmediato a Calma Sensorial / prefers-reduced-motion
    if (prefersReducedMotion()) {
      const quickTimer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
      }, 650);
      return () => window.clearTimeout(quickTimer);
    }

    const ctx = gsap.context(() => {
      const root = rootRef.current!;
      const strokePaths = archGroupRef.current
        ? Array.from(archGroupRef.current.querySelectorAll<SVGGeometryElement>('[data-draw]'))
        : [];

      // Preparar longitudes exactas de trazado arquitectónico SVG
      strokePaths.forEach((path) => {
        const len = path.getTotalLength ? path.getTotalLength() : 600;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 1
        });
      });

      gsap.set(root, { clipPath: 'inset(0% 0% 0% 0%)' });
      gsap.set(apertureRef.current, {
        clipPath: 'inset(50% 0% 50% 0% round 22px)',
        opacity: 1,
        scale: 0.96
      });

      plateRefs.current.forEach((plate, idx) => {
        if (!plate) return;
        gsap.set(plate, {
          clipPath: idx === 0 ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
          zIndex: idx + 1
        });
      });

      imgRefs.current.forEach((img) => {
        if (!img) return;
        gsap.set(img, { scale: 1.2, filter: 'contrast(1.06) brightness(0.92)' });
      });

      gsap.set(horizonRef.current, { scaleX: 0, opacity: 0, transformOrigin: '50% 50%' });
      gsap.set(letterRefs.current, { yPercent: 118, letterSpacing: '0.07em' });
      gsap.set(subtitleRef.current, { yPercent: -120, opacity: 0 });
      gsap.set(locationLineRef.current, { y: 10, opacity: 0 });
      gsap.set(glowRef.current, { scale: 0.72, opacity: 0 });

      const odometer = { year: 1026 };
      const setMetaText = (yearText: string, epochText: string, catText: string) => {
        if (yearNodeRef.current) yearNodeRef.current.textContent = yearText;
        if (epochNodeRef.current) epochNodeRef.current.textContent = epochText;
        if (catalogNodeRef.current) catalogNodeRef.current.textContent = catText;
      };

      setMetaText('1026', 'PALAU NACIONAL · MONTJUÏC', 'ARCHIVO MILENARIO');

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        }
      });
      tlRef.current = tl;

      // =========================================================
      // ACTO I (0.00s -> 0.88s): TRAZO ARQUITECTÓNICO & ODÓMETRO
      // =========================================================
      tl.to(
        glowRef.current,
        {
          scale: 1.08,
          opacity: 1,
          duration: 1.4,
          ease: 'power2.out'
        },
        0
      );

      tl.to(
        strokePaths,
        {
          strokeDashoffset: 0,
          duration: 0.92,
          stagger: 0.06,
          ease: 'power3.inOut'
        },
        0.02
      );

      tl.to(
        odometer,
        {
          year: 1123,
          duration: 0.78,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (yearNodeRef.current) {
              yearNodeRef.current.textContent = String(Math.round(odometer.year));
            }
          }
        },
        0.06
      );

      // =========================================================
      // ACTO II (0.82s -> 2.18s): OBTURADOR ÓPTICO DE 4 MAESTROS
      // =========================================================
      tl.add(() => {
        setMetaText(
          MASTERWORKS[0].year,
          MASTERWORKS[0].epoch,
          MASTERWORKS[0].catalog
        );
      }, 0.8);

      // Apertura de ventana áurea desde el eje central
      tl.to(
        apertureRef.current,
        {
          clipPath: 'inset(0% 0% 0% 0% round 22px)',
          scale: 1,
          duration: 0.56,
          ease: 'expo.out'
        },
        0.78
      );

      if (imgRefs.current[0]) {
        tl.to(
          imgRefs.current[0],
          {
            scale: 1.03,
            duration: 0.65,
            ease: 'power3.out'
          },
          0.78
        );
      }

      // Cortes de obturador para obras 2, 3 y 4
      const cutTimings = [1.14, 1.48, 1.82];
      cutTimings.forEach((time, i) => {
        const idx = i + 1;
        const plate = plateRefs.current[idx];
        const img = imgRefs.current[idx];
        const meta = MASTERWORKS[idx];

        tl.add(() => {
          setMetaText(meta.year, meta.epoch, meta.catalog);
        }, time);

        if (plate) {
          tl.to(
            plate,
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.36,
              ease: 'expo.out'
            },
            time
          );
        }
        if (img) {
          tl.to(
            img,
            {
              scale: 1.02,
              duration: 0.55,
              ease: 'power3.out'
            },
            time
          );
        }
      });

      // =========================================================
      // ACTO III (2.18s -> 3.35s): HORIZONTE BERMELLÓN & M·N·A·C
      // =========================================================
      // La ventana se comprime en un haz horizontal de 1.5px
      tl.to(
        apertureRef.current,
        {
          clipPath: 'inset(49.5% 0% 49.5% 0% round 2px)',
          scaleX: 1.12,
          duration: 0.38,
          ease: 'expo.inOut'
        },
        2.16
      );

      tl.to(
        apertureRef.current,
        {
          opacity: 0,
          duration: 0.14,
          ease: 'power2.out'
        },
        2.48
      );

      // Atenuar suavemente las líneas del plano y el HUD de cronología
      tl.to(
        [archGroupRef.current, hudRef.current],
        {
          opacity: 0.16,
          duration: 0.45,
          ease: 'power2.out'
        },
        2.22
      );

      // Línea de horizonte bermellón (#F14A32) se despliega con precisión
      tl.fromTo(
        horizonRef.current,
        { scaleX: 0.08, opacity: 1 },
        {
          scaleX: 1,
          opacity: 1,
          duration: 0.54,
          ease: 'expo.out'
        },
        2.32
      );

      // Ascenso escultórico letra a letra desde máscara invisible
      tl.to(
        letterRefs.current,
        {
          yPercent: 0,
          letterSpacing: '-0.045em',
          duration: 0.72,
          stagger: 0.052,
          ease: 'expo.out'
        },
        2.36
      );

      // Subtítulo institucional emerge en espejo bajo la línea bermellón
      tl.to(
        subtitleRef.current,
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.58,
          ease: 'power4.out'
        },
        2.56
      );

      tl.to(
        locationLineRef.current,
        {
          y: 0,
          opacity: 1,
          duration: 0.48,
          ease: 'power3.out'
        },
        2.72
      );

      // Pausa noble de lectura (380ms) y elevación de telón monolítico sin corte brusco
      tl.to(
        lockupRef.current,
        {
          y: -18,
          scale: 0.97,
          duration: 0.78,
          ease: 'expo.inOut'
        },
        3.32
      );

      tl.to(
        root,
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.8,
          ease: 'expo.inOut'
        },
        3.32
      );
    }, rootRef);

    return () => ctx.revert();
  }, [assetsReady, onComplete]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Obertura del Museu Nacional d'Art de Catalunya"
      className="fixed inset-0 z-[220] bg-[#141413] text-[#EAE6DC] overflow-hidden select-none flex flex-col justify-between will-change-[clip-path]"
    >
      {/* Textura óptica de grano analógico ultrafino (0 red externa) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.035] mix-blend-overlay"
      >
        <filter id="mnac-overture-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#mnac-overture-grain)" />
      </svg>

      {/* Luz cenital volumétrica de sala */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, rgba(241, 74, 50, 0.11) 0%, rgba(209, 204, 191, 0.045) 36%, rgba(20, 20, 19, 0) 70%)'
        }}
      />

      {/* Geometría arquitectónica SVG: Cúpula del Palau Nacional y Ábside Románico */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <g
          ref={archGroupRef}
          fill="none"
          stroke="rgba(209, 204, 191, 0.22)"
          strokeWidth="1"
        >
          {/* Ejes cardinales de plano arquitectónico */}
          <line data-draw x1="500" y1="80" x2="500" y2="920" stroke="rgba(209, 204, 191, 0.12)" />
          <line data-draw x1="120" y1="500" x2="880" y2="500" stroke="rgba(209, 204, 191, 0.12)" />

          {/* Gran Arco del Ábside y Cúpula Central */}
          <path data-draw d="M 270 760 L 270 470 A 230 230 0 0 1 730 470 L 730 760" />
          <path
            data-draw
            d="M 325 760 L 325 470 A 175 175 0 0 1 675 470 L 675 760"
            stroke="rgba(209, 204, 191, 0.15)"
          />

          {/* Óculo de la Sala Oval */}
          <circle data-draw cx="500" cy="470" r="118" stroke="rgba(241, 74, 50, 0.28)" />
          <circle data-draw cx="500" cy="470" r="290" stroke="rgba(209, 204, 191, 0.1)" />
        </g>
      </svg>

      {/* BARRA SUPERIOR: COORDENADAS & BOTÓN SALTAR */}
      <div className="relative z-20 pt-safe px-6 md:px-12 pt-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.22em] text-[#D1CCBF]/55 tabular-nums">
          <span className="w-1.5 h-1.5 rounded-full bg-mnac-accent" />
          <span>41°22′06″N · MONTJUÏC</span>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticService.light();
            finishWithCurtain();
          }}
          className="min-h-[38px] px-4 py-1.5 rounded-full border border-white/15 bg-black/35 backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.2em] text-[#EAE6DC]/80 hover:text-white hover:border-white/35 active:scale-95 transition-all flex items-center gap-1.5"
        >
          <span>Saltar</span>
          <ArrowRight size={12} />
        </button>
      </div>

      {/* ESCENARIO CENTRAL: OBTURADOR DE OBRAS + MONOGRAMA ESCULPIDO */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6">
        {/* Ventana Áurea de Obras Maestras (Acto II) */}
        <div
          ref={apertureRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="absolute w-[215px] sm:w-[265px] md:w-[295px] aspect-[3/4] rounded-[22px] overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.85)] border border-white/20 bg-black will-change-[clip-path,transform]"
        >
          {MASTERWORKS.map((work, idx) => (
            <div
              key={work.src}
              ref={(el) => {
                plateRefs.current[idx] = el;
              }}
              className="absolute inset-0 overflow-hidden will-change-[clip-path]"
            >
              <img
                ref={(el) => {
                  imgRefs.current[idx] = el;
                }}
                src={work.src}
                alt=""
                style={{ objectPosition: work.position }}
                className="w-full h-full object-cover will-change-transform"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
            </div>
          ))}

          {/* Retícula interna sutil de conservación */}
          <div className="pointer-events-none absolute inset-3 rounded-[14px] border border-white/15 flex flex-col justify-between p-3">
            <div className="flex justify-between items-center text-[9px] font-mono uppercase tracking-widest text-white/80 tabular-nums">
              <span ref={catalogNodeRef}>01 / 04 · MNAC 015966</span>
            </div>
            <div className="flex justify-between items-end">
              <span className="w-2 h-2 border-l border-b border-white/60" />
              <span className="w-2 h-2 border-r border-b border-white/60" />
            </div>
          </div>
        </div>

        {/* Monograma Monumental MNAC + Horizonte Bermellón (Acto III) */}
        <div ref={lockupRef} className="relative flex flex-col items-center text-center">
          {/* Máscara de línea base para las 4 letras */}
          <div className="overflow-hidden px-3 py-1">
            <div
              className="flex items-baseline justify-center font-display font-extrabold text-[4.5rem] sm:text-[6.5rem] md:text-[8.5rem] leading-[0.92] text-[#EAE6DC]"
              aria-label="MNAC"
            >
              {LETTERS.map((char, idx) => (
                <span
                  key={char}
                  ref={(el) => {
                    letterRefs.current[idx] = el;
                  }}
                  className="inline-block will-change-transform"
                >
                  {char}
                </span>
              ))}
            </div>
          </div>

          {/* Horizonte Bermellón de precisión */}
          <div
            ref={horizonRef}
            style={{ opacity: 0 }}
            className="w-48 sm:w-64 md:w-80 h-[1.5px] bg-mnac-accent my-4 shadow-[0_0_18px_rgba(241,74,50,0.65)] will-change-transform"
          />

          {/* Subtítulo en máscara espejo */}
          <div className="overflow-hidden py-0.5">
            <div
              ref={subtitleRef}
              style={{ opacity: 0 }}
              className="text-[11px] sm:text-xs font-sans font-bold uppercase tracking-[0.34em] text-mnac-accent will-change-transform"
            >
              Museu Nacional d&apos;Art de Catalunya
            </div>
          </div>

          <div
            ref={locationLineRef}
            style={{ opacity: 0 }}
            className="mt-2.5 text-[10px] font-mono uppercase tracking-[0.24em] text-[#D1CCBF]/55"
          >
            Palau Nacional · Barcelona
          </div>
        </div>
      </div>

      {/* BARRA INFERIOR: ODÓMETRO CRONOLÓGICO MILENARIO */}
      <div
        ref={hudRef}
        className="relative z-20 pb-safe px-6 md:px-12 pb-7 flex items-end justify-between gap-4"
      >
        <div>
          <span className="block text-[9px] font-mono uppercase tracking-[0.24em] text-[#D1CCBF]/45 mb-1">
            Cronología de Sala
          </span>
          <span
            ref={epochNodeRef}
            className="block text-[11px] font-sans font-semibold uppercase tracking-[0.2em] text-[#EAE6DC]/85"
          >
            PALAU NACIONAL · MONTJUÏC
          </span>
        </div>

        <div className="text-right">
          <span className="block text-[9px] font-mono uppercase tracking-[0.24em] text-mnac-accent mb-0.5">
            Año
          </span>
          <span
            ref={yearNodeRef}
            className="font-display font-light text-3xl sm:text-4xl tracking-tight text-[#EAE6DC] tabular-nums leading-none"
          >
            1026
          </span>
        </div>
      </div>
    </div>
  );
};

export default MnacOvertureIntro;
