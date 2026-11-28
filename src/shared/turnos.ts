// Turnos: los horarios en que la Instructora da clase ("7 am", "8:30", "16 hs"). Los escribe ella;
// acá solo se interpreta la hora para mostrarlos en orden del día.
import type { Turno } from './tipos'

/**
 * Minutos desde la medianoche según lo que escribió ("7 am" → 420, "16 hs" → 960, "8:30" → 510,
 * "4 pm" → 960). null si no se reconoce una hora (por ejemplo "Sábados").
 */
export function horaDeTurno(nombre: string): number | null {
  const m = /(\d{1,2})(?:\s*[:.h]\s*(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?|hs?\.?)?/i.exec(nombre)
  if (!m) return null
  let horas = Number(m[1])
  const minutos = m[2] ? Number(m[2]) : 0
  const sufijo = (m[3] ?? '').toLowerCase().replace(/[\s.]/g, '')
  if (sufijo === 'pm' && horas < 12) horas += 12
  if (sufijo === 'am' && horas === 12) horas = 0
  if (horas > 23 || minutos > 59) return null
  return horas * 60 + minutos
}

/** Turnos en orden del día; los que no tienen hora reconocible van al final, por nombre. */
export function ordenarTurnos<T extends Pick<Turno, 'nombre'>>(turnos: readonly T[]): T[] {
  return [...turnos].sort((a, b) => {
    const ha = horaDeTurno(a.nombre)
    const hb = horaDeTurno(b.nombre)
    if (ha !== null && hb !== null && ha !== hb) return ha - hb
    if (ha === null && hb !== null) return 1
    if (ha !== null && hb === null) return -1
    return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base', numeric: true })
  })
}

/** Nombre de turno listo para guardar, o el motivo por el que no sirve. */
export function validarNombreTurno(nombre: string, existentes: readonly Pick<Turno, 'id' | 'nombre'>[], idPropio?: string): { ok: true; nombre: string } | { ok: false; error: string } {
  const limpio = nombre.trim().replace(/\s+/g, ' ')
  if (!limpio) return { ok: false, error: 'Escribí el nombre del turno (por ejemplo "7 am").' }
  if (limpio.length > 30) return { ok: false, error: 'El nombre del turno es muy largo (máximo 30 letras).' }
  const igual = existentes.find((t) => t.id !== idPropio && t.nombre.localeCompare(limpio, 'es', { sensitivity: 'base' }) === 0)
  if (igual) return { ok: false, error: `Ya hay un turno "${igual.nombre}".` }
  return { ok: true, nombre: limpio }
}
