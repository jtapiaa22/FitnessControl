// Pasa el logo (data URL) por un <canvas> para detectar y quitar un fondo blanco pegado
// (la lógica de píxeles está en @shared/quitarFondo, con pruebas).
import { quitarFondoClaro, tieneFondoClaro } from '@shared/quitarFondo'

/** Los logos se procesan a este tamaño máximo (sobra para el encabezado del Reporte). */
const LADO_MAXIMO = 800

async function aLienzo(dataUrl: string): Promise<{ lienzo: HTMLCanvasElement; ctx: CanvasRenderingContext2D; datos: ImageData }> {
  const imagen = new Image()
  imagen.src = dataUrl
  await imagen.decode()
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.naturalWidth, imagen.naturalHeight))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala))
  lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala))
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  return { lienzo, ctx, datos: ctx.getImageData(0, 0, lienzo.width, lienzo.height) }
}

/** true si el logo trae un fondo blanco alrededor (se vería un cuadrado sobre fondos oscuros). */
export async function logoConFondoClaro(dataUrl: string): Promise<boolean> {
  try {
    const { datos } = await aLienzo(dataUrl)
    return tieneFondoClaro(datos.data, datos.width, datos.height)
  } catch {
    return false
  }
}

/** El mismo logo con el fondo blanco transparente, como PNG. */
export async function logoSinFondo(dataUrl: string): Promise<string> {
  const { lienzo, ctx, datos } = await aLienzo(dataUrl)
  quitarFondoClaro(datos.data, datos.width, datos.height)
  ctx.putImageData(datos, 0, 0)
  return lienzo.toDataURL('image/png')
}
