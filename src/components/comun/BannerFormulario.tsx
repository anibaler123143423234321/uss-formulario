import React from 'react';

interface BannerFormularioProps {
  titulo: string;
  /** Periodo u otra línea corta bajo el título. */
  subtitulo?: string;
  nota?: string;
}

/** Cabecera morada de los formularios públicos (encuesta docente, webinar). */
export function BannerFormulario({ titulo, subtitulo, nota }: BannerFormularioProps) {
  return (
    <div className="bg-[#4c1d95] text-white rounded-2xl p-6 sm:p-7 text-center shadow-sm space-y-1">
      <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-snug">{titulo}</h1>
      {subtitulo && (
        <p className="text-sm font-semibold tracking-wide text-purple-100 uppercase">{subtitulo}</p>
      )}
      {nota && <p className="text-xs text-purple-200/90 font-normal pt-0.5">{nota}</p>}
    </div>
  );
}
