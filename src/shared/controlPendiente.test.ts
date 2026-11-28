import { describe, expect, it } from 'vitest'
import { diasParaProximoControl, estadoDeControl } from './controlPendiente'

describe('estadoDeControl', () => {
  it('el Control queda pendiente el día que se cumple la Frecuencia de control', () => {
    const estado = estadoDeControl({ ultimoControl: '2026-11-18', frecuenciaDias: 7, hoy: '2026-11-25' })
    expect(estado).toEqual({ pendiente: true, proximaFecha: '2026-11-25', diasDeAtraso: 0 })
  })

  it('no está pendiente antes de esa fecha', () => {
    const estado = estadoDeControl({ ultimoControl: '2026-11-18', frecuenciaDias: 7, hoy: '2026-11-24' })
    expect(estado).toEqual({ pendiente: false, proximaFecha: '2026-11-25', diasDeAtraso: 0 })
  })

  it('cuenta los días de atraso', () => {
    const estado = estadoDeControl({ ultimoControl: '2026-11-18', frecuenciaDias: 7, hoy: '2026-11-28' })
    expect(estado.diasDeAtraso).toBe(3)
  })

  it('respeta frecuencias distintas y el cambio de mes y de año', () => {
    expect(estadoDeControl({ ultimoControl: '2026-11-28', frecuenciaDias: 14, hoy: '2026-12-01' }).proximaFecha).toBe('2026-12-12')
    expect(estadoDeControl({ ultimoControl: '2026-12-26', frecuenciaDias: 10, hoy: '2027-01-01' }).proximaFecha).toBe('2027-01-05')
  })

  it('un Alumno sin Controles está pendiente de su primer Control', () => {
    const estado = estadoDeControl({ ultimoControl: null, frecuenciaDias: 7, hoy: '2026-11-25' })
    expect(estado).toEqual({ pendiente: true, proximaFecha: null, diasDeAtraso: 0 })
  })
})

describe('diasParaProximoControl', () => {
  const dias = (ultimoControl: string | null, hoy: string) =>
    diasParaProximoControl(estadoDeControl({ ultimoControl, frecuenciaDias: 7, hoy }), hoy)

  it('avisa desde 5 días antes hasta el día anterior', () => {
    // Próximo Control: 2026-11-25
    expect(dias('2026-11-18', '2026-11-19')).toBeNull() // faltan 6
    expect(dias('2026-11-18', '2026-11-20')).toBe(5)
    expect(dias('2026-11-18', '2026-11-24')).toBe(1)
  })

  it('el día del Control o con atraso ya no es "próximo" (es pendiente)', () => {
    expect(dias('2026-11-18', '2026-11-25')).toBeNull()
    expect(dias('2026-11-18', '2026-11-27')).toBeNull()
  })

  it('sin Controles no hay fecha para avisar', () => {
    expect(dias(null, '2026-11-25')).toBeNull()
  })
})
