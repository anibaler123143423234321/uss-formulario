import { buscarEnNomina, getEventoPorId, getSupabaseClient } from './supabase';
import type { CapacitacionEvento, EncuestaDocenteAsignacion } from './types';

/*
 * Registro de participación en el webinar (/webinar?id=). Cada registro pertenece
 * a un evento de encuesta docente y a un estudiante de su nómina; la tabla
 * tbl_webinar_participaciones (migración v37 de ecosistema-cinf) admite una fila
 * por estudiante y evento.
 */

/** Usuario que la encuesta deja aquí al pasar al webinar, para no escribirlo otra vez. */
export const CLAVE_USUARIO_WEBINAR = 'uss-webinar-usuario';

export interface EstudianteWebinar {
  evento: CapacitacionEvento;
  /** Primera fila de su nómina: nombre, correo, plan y campus. */
  estudiante: EncuestaDocenteAsignacion;
  registrado: boolean;
  fechaRegistro?: string;
}

export function estadoWebinar(evento?: CapacitacionEvento | null): {
  abierto: boolean;
  motivo?: string;
} {
  if (!evento) return { abierto: false, motivo: 'No hay un webinar activo en este momento.' };
  if (evento.webinar_activo === false) {
    return { abierto: false, motivo: 'El registro de asistencia para este webinar está cerrado.' };
  }
  if (evento.webinar_hasta) {
    const limite = new Date(evento.webinar_hasta).getTime();
    if (!Number.isNaN(limite) && Date.now() > limite) {
      return {
        abierto: false,
        motivo: 'El plazo para registrar tu asistencia en este webinar ya finalizó.',
      };
    }
  }
  return { abierto: true };
}

export async function consultarEstudianteWebinar(
  credencial: string,
  eventoId?: number
): Promise<{ success: true; datos: EstudianteWebinar } | { success: false; error: string }> {
  const busqueda = await buscarEnNomina(credencial, eventoId);
  if (!busqueda.success) return { success: false, error: busqueda.error || 'No se pudo consultar la nómina.' };
  const estado = estadoWebinar(busqueda.evento);
  if (!estado.abierto || !busqueda.evento) {
    return { success: false, error: estado.motivo || 'No hay un webinar activo en este momento.' };
  }

  const estudiante = busqueda.asignaciones?.[0];
  if (!estudiante) {
    return {
      success: false,
      error: `No encontramos "${credencial}" en la nómina de este periodo. Revisa tu usuario institucional.`,
    };
  }

  const correoNormalizado = estudiante.correo.trim().toLowerCase();
  const supabase = getSupabaseClient();
  const { data: registros } = supabase
    ? await supabase
        .from('tbl_webinar_participaciones')
        .select('id, created_at')
        .eq('evento_id', busqueda.evento.id)
        .ilike('correo', correoNormalizado)
        .limit(1)
    : { data: null };

  const registro = registros?.[0];
  return {
    success: true,
    datos: {
      evento: busqueda.evento,
      estudiante,
      registrado: !!registro,
      fechaRegistro: registro?.created_at,
    },
  };
}

export async function registrarParticipacionWebinar(
  eventoId: number,
  estudiante: EncuestaDocenteAsignacion
): Promise<{ success: boolean; yaRegistrado?: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, error: 'No se pudo conectar a la base de datos.' };
  }

  try {
    const eventoActual = await getEventoPorId(eventoId);
    const estado = estadoWebinar(eventoActual as CapacitacionEvento | null);
    if (!estado.abierto) {
      return { success: false, error: estado.motivo || 'El registro de asistencia para este webinar está cerrado.' };
    }

    const correoNormalizado = estudiante.correo.trim().toLowerCase();
    const { data: existentes } = await supabase
      .from('tbl_webinar_participaciones')
      .select('id')
      .eq('evento_id', eventoId)
      .ilike('correo', correoNormalizado)
      .limit(1);

    if (existentes && existentes.length > 0) {
      return { success: true, yaRegistrado: true };
    }

    const { error } = await supabase.from('tbl_webinar_participaciones').insert({
      evento_id: eventoId,
      correo: correoNormalizado,
      usuario: estudiante.usuario,
      estudiante: estudiante.estudiante,
      plan_estudio: estudiante.plan_estudio,
      campus: estudiante.campus ?? null,
    });

    if (error) {
      // Índice único (evento, correo): ya estaba registrado, no es un fallo.
      if (error.code === '23505') return { success: true, yaRegistrado: true };
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    console.error('Error registrando participación en el webinar:', err);
    return { success: false, error: err.message || String(err) };
  }
}
