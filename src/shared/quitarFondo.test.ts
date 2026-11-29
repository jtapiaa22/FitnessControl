import { describe, expect, it } from 'vitest'
import { quitarFondoClaro, tieneFondoClaro } from './quitarFondo'

// Imagen de prueba 20×20: fondo blanco, un círculo negro (radio 7) y adentro un punto blanco (radio 2),
// como un logo con letras blancas dentro de un círculo oscuro.
function logoDePrueba(fondo: [number, number, number, number] = [255, 255, 255, 255]) {
  const ancho = 20
  const alto = 20
  const d = new Uint8ClampedArray(ancho * alto * 4)
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const r = Math.hypot(x - 10, y - 10)
      const c = r <= 2 ? [255, 255, 255, 255] : r <= 7 ? [17, 17, 17, 255] : fondo
      d.set(c, (y * ancho + x) * 4)
    }
  }
  return { d, ancho, alto, alfa: (x: number, y: number) => d[(y * ancho + x) * 4 + 3] }
}

describe('tieneFondoClaro', () => {
  it('detecta un fondo blanco pegado', () => {
    const { d, ancho, alto } = logoDePrueba()
    expect(tieneFondoClaro(d, ancho, alto)).toBe(true)
  })

  it('un logo ya transparente no tiene fondo para quitar', () => {
    const { d, ancho, alto } = logoDePrueba([0, 0, 0, 0])
    expect(tieneFondoClaro(d, ancho, alto)).toBe(false)
  })

  it('un fondo de color (no blanco) no se toca', () => {
    const { d, ancho, alto } = logoDePrueba([242, 106, 27, 255])
    expect(tieneFondoClaro(d, ancho, alto)).toBe(false)
  })

  it('tolera el "casi blanco" de un JPG', () => {
    const { d, ancho, alto } = logoDePrueba([246, 248, 244, 255])
    expect(tieneFondoClaro(d, ancho, alto)).toBe(true)
  })
})

describe('quitarFondoClaro', () => {
  it('vuelve transparente el fondo pero no el blanco de adentro del logo', () => {
    const img = logoDePrueba()
    expect(quitarFondoClaro(img.d, img.ancho, img.alto)).toBeGreaterThan(0)
    expect(img.alfa(0, 0)).toBe(0) // esquina: fondo
    expect(img.alfa(19, 10)).toBe(0) // borde derecho: fondo
    expect(img.alfa(10, 10)).toBe(255) // el punto blanco del centro queda
    expect(img.alfa(10, 5)).toBe(255) // el círculo negro queda
    expect(tieneFondoClaro(img.d, img.ancho, img.alto)).toBe(false)
  })

  it('sin fondo claro no cambia nada', () => {
    const img = logoDePrueba([0, 0, 0, 0])
    expect(quitarFondoClaro(img.d, img.ancho, img.alto)).toBe(0)
  })
})
