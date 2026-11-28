import { describe, expect, it } from 'vitest'
import { ordenarAlumnos } from './orden'

type A = Parameters<typeof ordenarAlumnos>[0][number]
const alumno = (nombre: string, creadoEn: string, ultimoControl: string | null, frecuenciaDias = 7): A => ({
  nombre,
  creadoEn,
  ultimoControl,
  frecuenciaDias
})

const lista = [
  alumno('Carla', '2026-11-20T10:00:00Z', '2026-11-27'), // próximo 04/12
  alumno('ana', '2026-11-01T10:00:00Z', '2026-11-10'), // atrasada 11 días (vencía 17/11)
  alumno('Bruno', '2026-11-25T10:00:00Z', null), // sin controles
  alumno('Diego', '2026-11-10T10:00:00Z', '2026-11-24') // próximo 01/12
]
const nombres = (xs: A[]) => xs.map((x) => x.nombre)
const HOY = '2026-11-28'

describe('ordenarAlumnos', () => {
  it('por nombre, de la A a la Z sin importar mayúsculas', () => {
    expect(nombres(ordenarAlumnos(lista, 'nombre', HOY))).toEqual(['ana', 'Bruno', 'Carla', 'Diego'])
  })

  it('últimos agregados primero', () => {
    expect(nombres(ordenarAlumnos(lista, 'agregados', HOY))).toEqual(['Bruno', 'Carla', 'Diego', 'ana'])
  })

  it('último control más reciente primero; sin controles al final', () => {
    expect(nombres(ordenarAlumnos(lista, 'ultimoControl', HOY))).toEqual(['Carla', 'Diego', 'ana', 'Bruno'])
  })

  it('próximo control: los atrasados primero, después los que les toca antes', () => {
    // ana está atrasada; Bruno necesita su primer control; luego Diego (01/12) y Carla (04/12).
    expect(nombres(ordenarAlumnos(lista, 'proximoControl', HOY))).toEqual(['ana', 'Bruno', 'Diego', 'Carla'])
  })

  it('no modifica la lista original', () => {
    const copia = [...lista]
    ordenarAlumnos(lista, 'agregados', HOY)
    expect(lista).toEqual(copia)
  })
})
