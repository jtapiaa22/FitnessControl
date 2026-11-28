// Orden de la lista de Alumnos.
import { estadoDeControl } from './controlPendiente'

export type OrdenAlumnos = 'nombre' | 'agregados' | 'ultimoControl' | 'proximoControl'

export const ORDENES: { valor: OrdenAlumnos; nombre: string }[] = [
  { valor: 'nombre', nombre: 'Nombre (A-Z)' },
  { valor: 'agregados', nombre: 'Últimos agregados' },
  { valor: 'ultimoControl', nombre: 'Último control' },
  { valor: 'proximoControl', nombre: 'Próximo control' }
]

interface Ordenable {
  nombre: string
  /** Cuándo se dio de alta (ISO). */
  creadoEn: string
  /** Fecha del último Control (YYYY-MM-DD), o null si no tiene. */
  ultimoControl: string | null
  frecuenciaDias: number
}

const porNombre = (a: Ordenable, b: Ordenable) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })

/** Devuelve una lista nueva ordenada; ante empate, por nombre. */
export function ordenarAlumnos<T extends Ordenable>(alumnos: readonly T[], orden: OrdenAlumnos, hoy: string): T[] {
  const lista = [...alumnos]
  switch (orden) {
    case 'nombre':
      return lista.sort(porNombre)
    case 'agregados':
      return lista.sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || porNombre(a, b))
    case 'ultimoControl':
      // Los que nunca tuvieron Control van al final.
      return lista.sort((a, b) => (b.ultimoControl ?? '').localeCompare(a.ultimoControl ?? '') || porNombre(a, b))
    case 'proximoControl': {
      // 0 = atrasado (el más atrasado primero) · 1 = nunca tuvo Control · 2 = al día (el que le toca antes primero).
      const clave = (a: T): [number, string] => {
        const e = estadoDeControl({ ultimoControl: a.ultimoControl, frecuenciaDias: a.frecuenciaDias, hoy })
        if (e.proximaFecha === null) return [1, '']
        return [e.pendiente ? 0 : 2, e.proximaFecha]
      }
      return lista.sort((a, b) => {
        const [ga, fa] = clave(a)
        const [gb, fb] = clave(b)
        return ga - gb || fa.localeCompare(fb) || porNombre(a, b)
      })
    }
  }
}
