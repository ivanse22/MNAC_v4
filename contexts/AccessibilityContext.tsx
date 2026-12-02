import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

export type FontScaleLevel = 'normal' | 'large' | 'xlarge';

interface StoredAccessibilityPrefs {
  easyReading: boolean;
  highContrast: boolean;
  fontScale: FontScaleLevel;
  reduceMotion: boolean;
}

interface AccessibilityContextValue extends StoredAccessibilityPrefs {
  setEasyReading: (value: boolean) => void;
  toggleEasyReading: () => void;
  setHighContrast: (value: boolean) => void;
  toggleHighContrast: () => void;
  setFontScale: (scale: FontScaleLevel) => void;
  setReduceMotion: (value: boolean) => void;
  toggleReduceMotion: () => void;
  resetAccessibility: () => void;
  announce: (message: string) => void;
  activeCount: number;
  hasActiveCustomizations: boolean;
}

const STORAGE_KEY = 'mnac_a11y_prefs_v1';

function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function loadInitialPrefs(): StoredAccessibilityPrefs {
  const fallback: StoredAccessibilityPrefs = {
    easyReading: false,
    highContrast: false,
    fontScale: 'normal',
    reduceMotion: getSystemReducedMotion()
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredAccessibilityPrefs>;
    return {
      easyReading: Boolean(parsed.easyReading),
      highContrast: Boolean(parsed.highContrast),
      fontScale:
        parsed.fontScale === 'large' || parsed.fontScale === 'xlarge'
          ? parsed.fontScale
          : 'normal',
      reduceMotion:
        typeof parsed.reduceMotion === 'boolean'
          ? parsed.reduceMotion
          : fallback.reduceMotion
    };
  } catch {
    return fallback;
  }
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export const useAccessibility = (): AccessibilityContextValue => {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
};

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<StoredAccessibilityPrefs>(() => loadInitialPrefs());
  const [liveMessage, setLiveMessage] = useState<string>('');

  const announce = useCallback((message: string) => {
    setLiveMessage('');
    window.requestAnimationFrame(() => {
      setLiveMessage(message);
    });
  }, []);

  // Sincronizar con DOM (<html> y <body>) y persistir en localStorage
  useEffect(() => {
    if (typeof document === 'undefined') return;

    document.body.classList.toggle('easy-reading', prefs.easyReading);
    document.body.classList.toggle('high-contrast', prefs.highContrast);
    document.body.classList.toggle('reduce-motion', prefs.reduceMotion);
    document.documentElement.dataset.fontScale = prefs.fontScale;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const setEasyReading = useCallback(
    (value: boolean) => {
      setPrefs((prev) => {
        if (prev.easyReading === value) return prev;
        return { ...prev, easyReading: value };
      });
      announce(
        value
          ? 'Modo Lectura Fácil activado: tipografía hiperlegible, mayor espaciado y textos claros'
          : 'Modo Lectura Fácil desactivado'
      );
    },
    [announce]
  );

  const toggleEasyReading = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.easyReading;
      announce(
        next
          ? 'Modo Lectura Fácil activado: tipografía hiperlegible, mayor espaciado y textos claros'
          : 'Modo Lectura Fácil desactivado'
      );
      return { ...prev, easyReading: next };
    });
  }, [announce]);

  const setHighContrast = useCallback(
    (value: boolean) => {
      setPrefs((prev) => {
        if (prev.highContrast === value) return prev;
        return { ...prev, highContrast: value };
      });
      announce(
        value
          ? 'Modo Alto Contraste activado: contraste máximo AAA'
          : 'Modo Alto Contraste desactivado'
      );
    },
    [announce]
  );

  const toggleHighContrast = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.highContrast;
      announce(
        next
          ? 'Modo Alto Contraste activado: contraste máximo AAA'
          : 'Modo Alto Contraste desactivado'
      );
      return { ...prev, highContrast: next };
    });
  }, [announce]);

  const setFontScale = useCallback(
    (fontScale: FontScaleLevel) => {
      setPrefs((prev) => {
        if (prev.fontScale === fontScale) return prev;
        return { ...prev, fontScale };
      });
      const label =
        fontScale === 'xlarge'
          ? 'Tamaño de letra extra grande (125%)'
          : fontScale === 'large'
          ? 'Tamaño de letra grande (112.5%)'
          : 'Tamaño de letra estándar (100%)';
      announce(label);
    },
    [announce]
  );

  const setReduceMotion = useCallback(
    (value: boolean) => {
      setPrefs((prev) => {
        if (prev.reduceMotion === value) return prev;
        return { ...prev, reduceMotion: value };
      });
      announce(
        value
          ? 'Calma sensorial activada: animaciones reducidas'
          : 'Calma sensorial desactivada'
      );
    },
    [announce]
  );

  const toggleReduceMotion = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.reduceMotion;
      announce(
        next
          ? 'Calma sensorial activada: animaciones reducidas'
          : 'Calma sensorial desactivada'
      );
      return { ...prev, reduceMotion: next };
    });
  }, [announce]);

  const resetAccessibility = useCallback(() => {
    const resetState: StoredAccessibilityPrefs = {
      easyReading: false,
      highContrast: false,
      fontScale: 'normal',
      reduceMotion: false
    };
    setPrefs(resetState);
    announce('Preferencias de accesibilidad restablecidas a los valores predeterminados');
  }, [announce]);

  const activeCount = useMemo(() => {
    let count = 0;
    if (prefs.easyReading) count += 1;
    if (prefs.highContrast) count += 1;
    if (prefs.fontScale !== 'normal') count += 1;
    if (prefs.reduceMotion) count += 1;
    return count;
  }, [prefs]);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      ...prefs,
      setEasyReading,
      toggleEasyReading,
      setHighContrast,
      toggleHighContrast,
      setFontScale,
      setReduceMotion,
      toggleReduceMotion,
      resetAccessibility,
      announce,
      activeCount,
      hasActiveCustomizations: activeCount > 0
    }),
    [
      prefs,
      setEasyReading,
      toggleEasyReading,
      setHighContrast,
      toggleHighContrast,
      setFontScale,
      setReduceMotion,
      toggleReduceMotion,
      resetAccessibility,
      announce,
      activeCount
    ]
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      {/* Región ARIA Live global para lectores de pantalla (VoiceOver / TalkBack) */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </div>
    </AccessibilityContext.Provider>
  );
};
