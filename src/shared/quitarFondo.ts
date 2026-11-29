// Logos con fondo blanco pegado (por ejemplo, un PNG que WhatsApp convirtió a JPG): en un
// encabezado oscuro se ve un cuadrado blanco. Acá se detecta ese fondo y se vuelve transparente.
// Trabaja sobre los píxeles RGBA de un <canvas> (ImageData.data), sin depender del navegador.

/** Qué tan lejos del blanco puro está un píxel (0 = blanco; 255 = algún canal en 0). */
const lejosDelBlanco = (d: Uint8ClampedArray, i: number): number => 255 - Math.min(d[i]!, d[i + 1]!, d[i + 2]!)

/** Hasta acá es fondo del todo (transparente); hasta BORDE, se suaviza el contorno. */
const FONDO = 18
const BORDE = 48

/**
 * true si el borde de la imagen es casi todo blanco y opaco: o sea, el logo trae un fondo
 * claro pegado. Un logo ya transparente (bordes con alfa 0) da false.
 */
export function tieneFondoClaro(d: Uint8ClampedArray, ancho: number, alto: number): boolean {
  let claros = 0
  let total = 0
  const contar = (x: number, y: number) => {
    const i = (y * ancho + x) * 4
    total++
    if (d[i + 3]! > 200 && lejosDelBlanco(d, i) <= BORDE) claros++
  }
  for (let x = 0; x < ancho; x++) {
    contar(x, 0)
    contar(x, alto - 1)
  }
  for (let y = 1; y < alto - 1; y++) {
    contar(0, y)
    contar(ancho - 1, y)
  }
  return total > 0 && claros / total >= 0.8
}

/**
 * Vuelve transparente el fondo claro que toca los bordes de la imagen (relleno desde los
 * bordes), sin tocar el blanco que está adentro del logo. Los píxeles del contorno quedan
 * semitransparentes para que no se vea serruchado. Modifica `d` y devuelve cuántos cambió.
 */
export function quitarFondoClaro(d: Uint8ClampedArray, ancho: number, alto: number): number {
  const visto = new Uint8Array(ancho * alto)
  const pila: number[] = []
  const empujar = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= ancho || y >= alto) return
    const p = y * ancho + x
    if (visto[p]) return
    visto[p] = 1
    const i = p * 4
    if (d[i + 3]! > 0 && lejosDelBlanco(d, i) <= BORDE) pila.push(p)
  }
  for (let x = 0; x < ancho; x++) {
    empujar(x, 0)
    empujar(x, alto - 1)
  }
  for (let y = 0; y < alto; y++) {
    empujar(0, y)
    empujar(ancho - 1, y)
  }
  let cambiados = 0
  while (pila.length > 0) {
    const p = pila.pop()!
    const i = p * 4
    const lejos = lejosDelBlanco(d, i)
    // Fondo: transparente. Contorno: alfa proporcional a qué tan lejos del blanco está.
    const alfa = lejos <= FONDO ? 0 : Math.round(((lejos - FONDO) / (BORDE - FONDO)) * 255)
    d[i + 3] = Math.min(d[i + 3]!, alfa)
    cambiados++
    // Solo se sigue avanzando por el fondo (no a través del contorno hacia adentro del logo).
    if (lejos <= FONDO) {
      const x = p % ancho
      const y = (p - x) / ancho
      empujar(x + 1, y)
      empujar(x - 1, y)
      empujar(x, y + 1)
      empujar(x, y - 1)
    }
  }
  return cambiados
}
