import React from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';

interface PasoUsuarioProps {
  value: string;
  onChange: (valor: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
}

/** Primer paso de los formularios públicos: usuario institucional y «Siguiente». */
export function PasoUsuario({ value, onChange, onSubmit, isLoading }: PasoUsuarioProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3">
        <label htmlFor="usuario-institucional" className="block text-xs font-bold text-slate-800">
          Correo institucional <span className="text-rose-600 font-bold">*</span>
        </label>

        <div className="flex rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:border-[#4c1d95] focus-within:ring-2 focus-within:ring-purple-100 transition-all">
          <input
            id="usuario-institucional"
            type="text"
            required
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\s+/g, ''))}
            placeholder="tuusuario"
            className="flex-1 px-3.5 py-2.5 text-xs font-mono font-medium text-slate-900 outline-none"
          />
          <span className="px-3.5 py-2.5 bg-slate-50 text-slate-500 text-xs font-mono font-bold border-l border-slate-200 select-none flex items-center">
            @uss.edu.pe
          </span>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Ingresa tu nombre de usuario institucional sin el @uss.edu.pe.
        </p>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={isLoading || !value.trim()}
          className="px-6 py-2.5 rounded-lg bg-[#4c1d95] hover:bg-[#3b1277] text-white text-xs font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verificando nómina...</span>
            </>
          ) : (
            <>
              <span>Siguiente</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
