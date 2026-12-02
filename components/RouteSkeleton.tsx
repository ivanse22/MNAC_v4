import React from 'react';

/**
 * Esqueleto editorial mostrado mientras se descarga el chunk de una ruta.
 * Respeta Calma Sensorial: el shimmer se desactiva con body.reduce-motion.
 */
const RouteSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Cargando contenido"
    className="min-h-screen pt-28 px-5 sm:px-6 md:px-12 max-w-[1920px] mx-auto"
  >
    <span className="sr-only">Cargando contenido…</span>
    <div className="space-y-4 max-w-2xl" aria-hidden="true">
      <div className="h-3 w-28 rounded-full mnac-skeleton" />
      <div className="h-10 w-4/5 rounded-xl mnac-skeleton" />
      <div className="h-10 w-3/5 rounded-xl mnac-skeleton" />
      <div className="h-4 w-full rounded-full mnac-skeleton mt-6" />
      <div className="h-4 w-11/12 rounded-full mnac-skeleton" />
    </div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] rounded-2xl mnac-skeleton" />
      ))}
    </div>
  </div>
);

export default RouteSkeleton;
