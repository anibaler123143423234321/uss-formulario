import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AlertCircle, ArrowLeft, Calendar, CheckCircle2, Loader2, Lock, User, Video } from 'lucide-react';
import { getEventoActivo, getEventoPorId } from '../../lib/supabase';
import {
  CLAVE_USUARIO_WEBINAR,
  consultarEstudianteWebinar,
  estadoWebinar,
  registrarParticipacionWebinar,
  type EstudianteWebinar,
} from '../../lib/webinar';
import type { CapacitacionEvento } from '../../lib/types';
import { BannerFormulario } from '../comun/BannerFormulario';
import { PasoUsuario } from '../comun/PasoUsuario';

const leerIdDeLaUrl = (): number | undefined => {
  if (typeof window === 'undefined') return undefined;
  const valor = new URLSearchParams(window.location.search).get('id');
  return valor ? Number(valor) : undefined;
};

export default function RegistroWebinarReact() {
  const [eventoId] = useState<number | undefined>(leerIdDeLaUrl);
  const [evento, setEvento] = useState<CapacitacionEvento | null>(null);
  const [cargandoEvento, setCargandoEvento] = useState(true);
  const [step, setStep] = useState<'identificacion' | 'registro'>('identificacion');
  const [usuarioInput, setUsuarioInput] = useState('');
  const [datos, setDatos] = useState<EstudianteWebinar | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [recienRegistrado, setRecienRegistrado] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const yaLeyoSesion = useRef(false);

  // Periodo del banner antes de que el estudiante escriba su usuario
  useEffect(() => {
    (async () => {
      setCargandoEvento(true);
      const ev = eventoId ? await getEventoPorId(eventoId) : await getEventoActivo('ENCUESTA_DOCENTE');
      if (ev) setEvento(ev as CapacitacionEvento);
      setCargandoEvento(false);
    })();
  }, [eventoId]);

  const consultar = async (usuario: string) => {
    setErrorMsg(null);
    setIsLoading(true);
    const result = await consultarEstudianteWebinar(usuario, eventoId);
    setIsLoading(false);

    if (!result.success) {
      setErrorMsg(result.error);
      return;
    }
    setDatos(result.datos);
    setEvento(result.datos.evento);
    setRecienRegistrado(false);
    setStep('registro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Viene de la encuesta con «Siguiente»: su usuario ya está escrito, pasa directo
  useEffect(() => {
    if (yaLeyoSesion.current) return;
    yaLeyoSesion.current = true;
    let guardado: string | null = null;
    try {
      guardado = sessionStorage.getItem(CLAVE_USUARIO_WEBINAR);
      sessionStorage.removeItem(CLAVE_USUARIO_WEBINAR);
    } catch (e) {
      // Sin sessionStorage empieza en el primer paso
    }
    if (guardado) {
      setUsuarioInput(guardado);
      consultar(guardado);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSiguiente = (e: React.FormEvent) => {
    e.preventDefault();
    const limpio = usuarioInput.trim();
    if (!limpio) {
      setErrorMsg('Por favor ingresa tu usuario institucional.');
      return;
    }
    consultar(limpio);
  };

  const handleRegistrar = async () => {
    if (!datos || datos.registrado) return;
    setErrorMsg(null);
    setRegistrando(true);
    const result = await registrarParticipacionWebinar(datos.evento.id, datos.estudiante);
    setRegistrando(false);

    if (!result.success) {
      setErrorMsg(result.error || 'No se pudo registrar tu participación en el webinar.');
      return;
    }
    setDatos({ ...datos, registrado: true });
    setRecienRegistrado(!result.yaRegistrado);
    if (!result.yaRegistrado) {
      try {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      } catch (e) {
        // Ignorar si confetti falla
      }
    }
  };

  const cambiarUsuario = () => {
    setStep('identificacion');
    setUsuarioInput('');
    setDatos(null);
    setRecienRegistrado(false);
    setErrorMsg(null);
  };

  const estudiante = datos?.estudiante;
  const estado = cargandoEvento ? { abierto: true } : estadoWebinar(evento);

  return (
    <div className="w-full max-w-[640px] mx-auto space-y-3.5 my-2">
      <BannerFormulario
        titulo="REGISTRO DE PARTICIPACIÓN EN EL WEBINAR"
        subtitulo={evento?.periodo}
        nota="Registra tu asistencia con tu usuario institucional."
      />

      {!estado.abierto ? (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs text-center space-y-3 animate-in fade-in">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-slate-900">Registro cerrado</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            {estado.motivo || 'El registro de asistencia para este webinar no está disponible.'}
          </p>
        </div>
      ) : (
        <>
          {errorMsg && (
            <div
              role="alert"
              className="p-4 bg-white border border-rose-200 text-rose-700 text-xs rounded-2xl flex items-start gap-2.5 font-medium shadow-xs animate-in fade-in"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {step === 'identificacion' && (
            <PasoUsuario value={usuarioInput} onChange={setUsuarioInput} onSubmit={handleSiguiente} isLoading={isLoading} />
          )}

      {step === 'registro' && estudiante && datos && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <p className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <span>📋</span> Información del Estudiante
            </p>

            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-800 font-medium">
                <User className="w-4 h-4 text-slate-600 shrink-0" />
                <span>
                  <strong>Estudiante:</strong> {estudiante.estudiante}
                </span>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-slate-800 font-medium">
                <Calendar className="w-4 h-4 text-slate-600 shrink-0" />
                <span>
                  <strong>Plan de Estudio:</strong> {estudiante.plan_estudio} {estudiante.campus ? `· ${estudiante.campus}` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            {datos.registrado ? (
              <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-xs font-bold flex flex-col items-center justify-center gap-1 text-center">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    {recienRegistrado
                      ? 'Tu participación en el webinar quedó registrada.'
                      : 'Ya tienes registrada tu participación en este webinar.'}
                  </span>
                </div>
                {datos.fechaRegistro && !recienRegistrado && (
                  <span className="text-[11px] font-medium text-emerald-700/90">
                    Registrado el{' '}
                    {new Date(datos.fechaRegistro).toLocaleString('es-PE', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRegistrar}
                disabled={registrando}
                className="w-full px-6 py-3 rounded-xl bg-[#4c1d95] hover:bg-[#3b1277] text-white text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {registrando ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Registrando...</span>
                  </>
                ) : (
                  <>
                    <Video className="w-4 h-4" />
                    <span>Registrar participación en el webinar</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex justify-start pt-1">
            <button
              type="button"
              onClick={cambiarUsuario}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Cambiar de usuario
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
