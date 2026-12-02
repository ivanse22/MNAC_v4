import { ArtWork } from '../types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openPrintableDocument(title: string, bodyHtml: string) {
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} — MNAC</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #141414;
      background: #FFFFFF;
      margin: 0;
      padding: 40px 48px;
      line-height: 1.6;
    }
    header {
      border-bottom: 2px solid #141414;
      padding-bottom: 18px;
      margin-bottom: 28px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand {
      font-weight: 900;
      font-size: 28px;
      letter-spacing: -0.04em;
    }
    .subtitle {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      color: #F14A32;
      font-weight: 700;
      margin-bottom: 4px;
    }
    h1 {
      font-size: 26px;
      margin: 0 0 8px 0;
      line-height: 1.2;
    }
    .meta {
      font-size: 12px;
      color: #555;
    }
    .card {
      border: 1px solid #E2E0DC;
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 16px;
      page-break-inside: avoid;
    }
    .tag {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #F14A32;
      margin-bottom: 4px;
    }
    .card h2 {
      font-size: 18px;
      margin: 0 0 4px 0;
    }
    .artist {
      font-size: 12px;
      font-weight: 600;
      color: #444;
      margin-bottom: 10px;
    }
    .note {
      margin-top: 10px;
      padding: 10px 12px;
      background: #F8F7F4;
      border-left: 3px solid #F14A32;
      font-size: 13px;
    }
    footer {
      margin-top: 36px;
      padding-top: 14px;
      border-top: 1px solid #DDD;
      font-size: 11px;
      color: #666;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 16px 24px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:20px; display:flex; justify-content:flex-end;">
    <button onclick="window.print()" style="background:#141414;color:#fff;border:none;padding:10px 18px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;">
      Guardar como PDF / Imprimir
    </button>
  </div>
  ${bodyHtml}
  <footer>
    <span>Museu Nacional d'Art de Catalunya · Palau Nacional, Parc de Montjuïc, Barcelona</span>
    <span>Generado el ${new Date().toLocaleDateString('es-ES')}</span>
  </footer>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-mnac.html`;
    a.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function exportArtworkDossierPdf(
  heading: string,
  subtitle: string,
  artworks: ArtWork[],
  notesById: Record<string, string>,
  useTeacherDesc = false
) {
  const itemsHtml = artworks
    .map((art, idx) => {
      const note = notesById[art.id]?.trim();
      const desc = (useTeacherDesc ? art.teacherDescription : art.description) || art.description || '';
      return `
      <section class="card">
        <span class="tag">${idx + 1}. ${escapeHtml(art.period)} · ${escapeHtml(art.year)}</span>
        <h2>${escapeHtml(art.title)}</h2>
        <div class="artist">${escapeHtml(art.artist)}</div>
        <p style="margin:0; font-size:13.5px; color:#222;">${escapeHtml(desc)}</p>
        ${
          note
            ? `<div class="note"><strong>Notas personales:</strong> ${escapeHtml(note)}</div>`
            : ''
        }
      </section>`;
    })
    .join('');

  openPrintableDocument(
    heading,
    `<header>
      <div>
        <div class="subtitle">${escapeHtml(subtitle)}</div>
        <h1>${escapeHtml(heading)}</h1>
        <div class="meta">${artworks.length} obras seleccionadas de la colección permanente</div>
      </div>
      <div class="brand">MNAC</div>
    </header>
    ${itemsHtml}`
  );
}

export function exportAccessibilityGuidePdf() {
  openPrintableDocument(
    'Guía de Accesibilidad Universal',
    `<header>
      <div>
        <div class="subtitle">Compromiso Social · Atención al Visitante</div>
        <h1>Guía de Accesibilidad Universal</h1>
        <div class="meta">Recursos físicos, visuales, auditivos, cognitivos y sensoriales en sala</div>
      </div>
      <div class="brand">MNAC</div>
    </header>
    <section class="card">
      <span class="tag">01 · Movilidad Reducida</span>
      <h2>Acceso autónomo en todo el Palau Nacional</h2>
      <p>Acceso a cota cero desde las escaleras mecánicas de Montjuïc y aparcamiento reservado junto a fachada principal. Ascensores adaptados conectan Vestíbulo, Planta 1, Planta 2 y Mirador. Préstamo gratuito de sillas de ruedas y banquetas plegables en Guardarropía.</p>
    </section>
    <section class="card">
      <span class="tag">02 · Accesibilidad Visual</span>
      <h2>Lectura Fácil, Alto Contraste AAA y Recursos Táctiles</h2>
      <p>Acceso permitido con perros guía y de asistencia en todas las salas. Planos hápticos disponibles en el mostrador central y audioguía neuronal integrada en la app web con modos de Lectura Fácil (Atkinson Hyperlegible) y Alto Contraste AAA (21:1).</p>
    </section>
    <section class="card">
      <span class="tag">03 · Accesibilidad Auditiva y Cognitiva</span>
      <h2>Bucles Magnéticos, LSC y La Mochila Sensorial</h2>
      <p>Taquillas e Información equipadas con bucle de inducción magnética. Préstamo gratuito en taquillas de <strong>La Mochila Sensorial</strong> (auriculares con cancelación acústica, gafas con filtro lumínico y materiales de regulación táctil para personas con TEA o hipersensibilidad sensorial).</p>
      <div class="note"><strong>Contacto directo:</strong> accessibilitat@mnac.cat · +34 93 622 03 60</div>
    </section>`
  );
}
