import { describe, expect, it } from 'vitest'
import { horaDeTurno, ordenarTurnos, validarNombreTurno } from './turnos'

describe('horaDeTurno', () => {
  it('entiende las formas comunes de escribir una hora', () => {
    expect(horaDeTurno('7 am')).toBe(7 * 60)
    expect(horaDeTurno('7am')).toBe(7 * 60)
    expect(horaDeTurno('8:30')).toBe(8 * 60 + 30)
    expect(horaDeTurno('16 hs')).toBe(16 * 60)
    expect(horaDeTurno('16 pm')).toBe(16 * 60)
    expect(horaDeTurno('4 pm')).toBe(16 * 60)
    expect(horaDeTurno('4 p.m.')).toBe(16 * 60)
    expect(horaDeTurno('12 am')).toBe(0)
    expect(horaDeTurno('Turno 18.15')).toBe(18 * 60 + 15)
  })

  it('sin hora reconocible devuelve null', () => {
    expect(horaDeTurno('Sábados')).toBeNull()
    expect(horaDeTurno('Mañana')).toBeNull()
    expect(horaDeTurno('35 hs')).toBeNull()
  })
})

describe('ordenarTurnos', () => {
  it('ordena por hora del día y deja al final los que no tienen hora', () => {
    const turnos = [{ nombre: '16 pm' }, { nombre: 'Sábados' }, { nombre: '7 am' }, { nombre: '8:30' }, { nombre: '4 pm' }, { nombre: 'Online' }]
    expect(ordenarTurnos(turnos).map((t) => t.nombre)).toEqual(['7 am', '8:30', '4 pm', '16 pm', 'Online', 'Sábados'])
  })
})

describe('validarNombreTurno', () => {
  const existentes = [{ id: 'a', nombre: '7 am' }]

  it('limpia espacios de más', () => {
    expect(validarNombreTurno('  8   am ', existentes)).toEqual({ ok: true, nombre: '8 am' })
  })

  it('no acepta vacíos ni repetidos (sin importar mayúsculas)', () => {
    expect(validarNombreTurno('   ', existentes).ok).toBe(false)
    expect(validarNombreTurno('7 AM', existentes)).toEqual({ ok: false, error: 'Ya hay un turno "7 am".' })
  })

  it('al renombrar, el propio nombre no cuenta como repetido', () => {
    expect(validarNombreTurno('7 AM', existentes, 'a')).toEqual({ ok: true, nombre: '7 AM' })
  })
})
