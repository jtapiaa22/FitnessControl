import { describe, expect, it } from 'vitest'
import { coincideBusqueda } from './busqueda'

describe('coincideBusqueda', () => {
  it('encuentra el nombre sin importar tildes ni mayúsculas', () => {
    expect(coincideBusqueda('Ana Pérez', 'perez')).toBe(true)
    expect(coincideBusqueda('Ana Perez', 'PÉREZ')).toBe(true)
    expect(coincideBusqueda('Martín Gómez', 'martin go')).toBe(true)
  })

  it('una búsqueda vacía muestra a todos', () => {
    expect(coincideBusqueda('Ana Pérez', '   ')).toBe(true)
  })

  it('no encuentra lo que no está', () => {
    expect(coincideBusqueda('Ana Pérez', 'lopez')).toBe(false)
  })
})
