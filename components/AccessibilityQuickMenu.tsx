import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Sun,
  Sparkles,
  RotateCcw,
  X,
  ArrowRight,
  Type
} from 'lucide-react';
import { useAccessibility, FontScaleLevel } from '../contexts/AccessibilityContext';
import { hapticService } from '../services/hapticService';

interface AccessibilityQuickMenuProps {
  variant?: 'popover' | 'drawer' | 'embedded';
  onClose?: () => void;
}

const FONT_SCALE_OPTIONS: { id: FontScaleLevel; shortLabel: string; pctLabel: string; ariaLabel: string }[] = [
  { id: 'normal', shortLabel: 'A', pctLabel: '100%', ariaLabel: 'Tamaño estándar (100%)' },
  { id: 'large', shortLabel: 'A+', pctLabel: '112%', ariaLabel: 'Tamaño grande (112.5%)' },
  { id: 'xlarge', shortLabel: 'A++', pctLabel: '125%', ariaLabel: 'Tamaño extra grande (125%)' }
];

const AccessibilityQuickMenu: React.FC<AccessibilityQuickMenuProps> = ({
  variant = 'popover',
  onClose
}) => {
  const {
    easyReading,
    toggleEasyReading,
    highContrast,
    toggleHighContrast,
    fontScale,
    setFontScale,
    reduceMotion,
    toggleReduceMotion,
    resetAccessibility,
    hasActiveCustomizations
  } = useAccessibility();

  const isPopover = variant === 'popover';
  const isDrawer = variant === 'drawer';
  const isVerticalCard = isPopover || isDrawer;

  return (
    <div
      data-hc-surface
      role={isPopover ? 'dialog' : 'region'}
      aria-label="Ajustes de lectura y accesibilidad visual"
      className={
        isPopover
          ? 'w-[calc(100vw-2rem)] sm:w-[360px] rounded-3xl bg-[#1A1A1A]/98 backdrop-blur-2xl border border-white/15 shadow-2xl p-5 text-mnac-textPrimary animate-modal-in'
          : isDrawer
          ? 'w-full rounded-3xl bg-mnac-surface/80 border border-white/12 p-5 text-mnac-textPrimary shadow-xl'
          : 'w-full rounded-3xl bg-mnac-surface border border-white/12 p-6 md:p-8 text-mnac-textPrimary shadow-xl'
      }
    >
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-mnac-accent">
            Lectura y Visión
          </span>
          <h3 className="font-sans font-bold text-base sm:text-lg text-white leading-snug">
            Ajustes de Accesibilidad
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {hasActiveCustomizations && (
            <button
              type="button"
              onClick={() => {
                hapticService.light();
                resetAccessibility();
              }}
              className="min-h-[40px] px-3 rounded-full border border-white/15 text-xs font-semibold text-mnac-textSecondary hover:text-white hover:border-white/35 transition-colors flex items-center gap-1.5"
              aria-label="Restablecer ajustes de accesibilidad"
            >
              <RotateCcw size={13} />
              <span>Restablecer</span>
            </button>
          )}

          {isPopover && onClose && (
            <button
              type="button"
              onClick={() => {
                hapticService.light();
                onClose();
              }}
              aria-label="Cerrar ajustes de accesibilidad"
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-mnac-textSecondary hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Selector de Tamaño de Texto (A / A+ / A++) */}
      <div className="py-4 border-b border-white/10">
        <div className="flex items-center justify-between mb-2.5">
          <span className="flex items-center gap-2 text-sm font-semibold text-white">
            <Type size={16} className="text-mnac-accent shrink-0" />
            Tamaño de letra
          </span>
          <span className="text-xs font-mono text-mnac-textSecondary">
            {fontScale === 'xlarge' ? '125%' : fontScale === 'large' ? '112.5%' : '100%'}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Tamaño de letra"
          data-segmented-pill="true"
          className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-black/40 border border-white/10"
        >
          {FONT_SCALE_OPTIONS.map((opt) => {
            const isSelected = fontScale === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={opt.ariaLabel}
                data-pill-active={isSelected ? 'true' : undefined}
                onClick={() => {
                  hapticService.light();
                  setFontScale(opt.id);
                }}
                className={`min-h-[44px] rounded-xl px-2 py-2 flex flex-col items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-mnac-accent text-white font-bold shadow-md border border-transparent'
                    : 'text-mnac-textSecondary hover:text-white border border-transparent hover:border-white/20'
                }`}
              >
                <span
                  className={
                    opt.id === 'xlarge'
                      ? 'text-base leading-none font-bold'
                      : opt.id === 'large'
                      ? 'text-sm leading-none font-bold'
                      : 'text-xs leading-none font-bold'
                  }
                >
                  {opt.shortLabel}
                </span>
                <span className="text-[10px] opacity-85 mt-1 leading-none">{opt.pctLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interruptores principales con semántica ARIA role="switch" */}
      <div className={isVerticalCard ? 'divide-y divide-white/10' : 'grid grid-cols-1 lg:grid-cols-3 gap-3 pt-4'}>
        <SwitchRow
          icon={<BookOpen size={18} />}
          label="Lectura Fácil"
          description="Fuente hiperlegible sin cursivas, mayor interlineado y textos claros."
          checked={easyReading}
          onToggle={() => {
            hapticService.medium();
            toggleEasyReading();
          }}
          boxed={!isVerticalCard}
        />

        <SwitchRow
          icon={<Sun size={18} />}
          label="Alto Contraste (AAA)"
          description="Negro puro, textos blancos 21:1 y acentos ámbar con bordes nítidos."
          checked={highContrast}
          onToggle={() => {
            hapticService.medium();
            toggleHighContrast();
          }}
          boxed={!isVerticalCard}
        />

        <SwitchRow
          icon={<Sparkles size={18} />}
          label="Calma Sensorial"
          description="Pausa efectos parallax, vuelos animados y desplazamientos bruscos."
          checked={reduceMotion}
          onToggle={() => {
            hapticService.medium();
            toggleReduceMotion();
          }}
          boxed={!isVerticalCard}
        />
      </div>

      {/* Vista previa en vivo cuando está integrado en AccessibilityPage */}
      {!isVerticalCard && (
        <div className="mt-5 p-5 rounded-2xl bg-black/45 border border-white/12">
          <span className="block text-[10px] font-bold uppercase tracking-widest text-mnac-accent mb-2">
            Vista previa de lectura en tiempo real
          </span>
          <h4 className="font-serif italic text-2xl text-white mb-2">
            Ábside de Sant Climent de Taüll (c. 1123)
          </h4>
          <p data-easy-prose className="text-mnac-textPrimary/90 font-light text-base leading-relaxed">
            {easyReading
              ? 'Esta es la pintura mural más emblemática del museo. Fue pintada hace casi 900 años en una iglesia del Pirineo catalán y destaca por sus trazos firmes y sus colores intensos.'
              : 'Obra cumbre de la pintura mural románica europea, donde la simetría geométrica del Maiestas Domini articula una teofanía cromática sobre azul de aerinita.'}
          </p>
        </div>
      )}

      {/* Enlace completo al centro de accesibilidad en modo popover o drawer */}
      {isVerticalCard && (
        <div className="pt-3 mt-1 border-t border-white/10 flex justify-between items-center">
          <Link
            to="/visit/accessibility"
            onClick={() => {
              hapticService.light();
              onClose?.();
            }}
            className="min-h-[40px] w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-mnac-secondary hover:text-mnac-accent transition-colors"
          >
            <span>Guía de accesibilidad física y sensorial</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
};

interface SwitchRowProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  boxed?: boolean;
}

const SwitchRow: React.FC<SwitchRowProps> = ({
  icon,
  label,
  description,
  checked,
  onToggle,
  boxed = false
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-full text-left flex items-center justify-between gap-3.5 transition-colors ${
        boxed
          ? `p-4 rounded-2xl border ${
              checked
                ? 'bg-white/[0.06] border-mnac-accent'
                : 'bg-black/30 border-white/12 hover:border-white/25'
            }`
          : 'py-3.5 min-h-[56px] hover:bg-white/[0.03] rounded-xl px-1.5 -mx-1.5'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`mt-0.5 shrink-0 ${
            checked ? 'text-mnac-accent' : 'text-mnac-textSecondary'
          }`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-sans font-semibold text-sm sm:text-base text-white">
              {label}
            </span>
          </div>
          <p className="text-xs text-mnac-textSecondary leading-snug mt-0.5">
            {description}
          </p>
        </div>
      </div>

      {/* Indicador visual doble: estado textual explícito (ON/OFF) + pista táctil */}
      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
            checked ? 'text-mnac-accent' : 'text-mnac-textSecondary'
          }`}
        >
          {checked ? 'ON' : 'OFF'}
        </span>
        <span
          aria-hidden="true"
          data-pill-active={checked ? 'true' : undefined}
          className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-200 ${
            checked
              ? 'bg-mnac-accent border-mnac-accent'
              : 'bg-white/10 border-white/25'
          }`}
        >
          <span
            data-switch-thumb={checked ? 'checked' : 'unchecked'}
            className={`inline-block h-4 w-4 transform rounded-full transition-transform duration-200 ${
              checked
                ? 'translate-x-5 bg-white'
                : 'translate-x-1 bg-mnac-secondary'
            }`}
          />
        </span>
      </div>
    </button>
  );
};

export default AccessibilityQuickMenu;
