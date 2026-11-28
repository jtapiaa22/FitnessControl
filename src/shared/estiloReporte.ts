// Estilo del Reporte: lo que cada Instructora puede personalizar para que el PDF se vea "suyo".
// Regla: los datos (tabla, gráficos, números) siempre van sobre blanco y legibles; lo que se
// personaliza es lo que los rodea (encabezado, títulos, acentos, pie). Por eso las opciones son
// cerradas y los colores se corrigen solos si no tienen contraste suficiente.

export type EstiloEncabezado = 'clasico' | 'banda' | 'oscuro'
export type Tipografia = 'moderna' | 'deportiva' | 'clasica'

export interface EstiloReporte {
  /** Color de marca (#rrggbb): encabezado, títulos, acentos y la serie principal de los gráficos. */
  color: string
  /** Color oscuro de marca (#rrggbb): fondo del encabezado "oscuro". */
  colorOscuro: string
  encabezado: EstiloEncabezado
  /** Color de las letras del encabezado (#rrggbb); null = automático (el que mejor se lee). */
  textoEncabezado: string | null
  /** Foto para el fondo del encabezado (data URL JPEG, ya achicada). Solo en "banda" y "oscuro". */
  fotoEncabezado: string | null
  /** El logo muy tenue de fondo en la hoja. */
  logoDeFondo: boolean
  /** Texto propio del pie (dirección, Instagram, una frase). */
  pie: string | null
  tipografia: Tipografia
}

export const ESTILO_ORIGINAL: EstiloReporte = {
  color: '#1a9e6b',
  colorOscuro: '#1c2420',
  encabezado: 'clasico',
  textoEncabezado: null,
  fotoEncabezado: null,
  logoDeFondo: false,
  pie: null,
  tipografia: 'moderna'
}

export const LARGO_MAXIMO_PIE = 120

export const ENCABEZADOS: { valor: EstiloEncabezado; nombre: string; descripcion: string }[] = [
  { valor: 'clasico', nombre: 'Clásico', descripcion: 'Blanco con una línea de tu color' },
  { valor: 'banda', nombre: 'Banda de color', descripcion: 'Franja de tu color con tus datos' },
  { valor: 'oscuro', nombre: 'Oscuro', descripcion: 'Franja oscura con detalles de tu color' }
]

export const TIPOGRAFIAS: { valor: Tipografia; nombre: string }[] = [
  { valor: 'moderna', nombre: 'Moderna' },
  { valor: 'deportiva', nombre: 'Deportiva' },
  { valor: 'clasica', nombre: 'Clásica' }
]

/** Colores sugeridos (además del selector libre). */
export const COLORES_SUGERIDOS = ['#1a9e6b', '#f26a1b', '#e02d3c', '#2f6fde', '#7a4fd6', '#e0457b', '#0f9fb0', '#1c1c1e']
export const OSCUROS_SUGERIDOS = ['#1c2420', '#111111', '#1b2333', '#2b1d2f', '#3a2a1e']

const HEX = /^#[0-9a-f]{6}$/i
const esHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v)

/** Estilo guardado (JSON) a estilo válido: lo que falte o esté mal vuelve al original. */
export function leerEstilo(valor: unknown): EstiloReporte {
  let o: Record<string, unknown> = {}
  try {
    o = (typeof valor === 'string' ? JSON.parse(valor) : valor) ?? {}
  } catch {
    o = {}
  }
  if (typeof o !== 'object' || Array.isArray(o)) o = {}
  const pie = typeof o.pie === 'string' ? o.pie.trim().slice(0, LARGO_MAXIMO_PIE) : ''
  return {
    color: esHex(o.color) ? o.color.toLowerCase() : ESTILO_ORIGINAL.color,
    colorOscuro: esHex(o.colorOscuro) ? o.colorOscuro.toLowerCase() : ESTILO_ORIGINAL.colorOscuro,
    encabezado: ENCABEZADOS.some((e) => e.valor === o.encabezado) ? (o.encabezado as EstiloEncabezado) : ESTILO_ORIGINAL.encabezado,
    textoEncabezado: esHex(o.textoEncabezado) ? o.textoEncabezado.toLowerCase() : null,
    fotoEncabezado: typeof o.fotoEncabezado === 'string' && o.fotoEncabezado.startsWith('data:image/') ? o.fotoEncabezado : null,
    logoDeFondo: o.logoDeFondo === true,
    pie: pie || null,
    tipografia: TIPOGRAFIAS.some((t) => t.valor === o.tipografia) ? (o.tipografia as Tipografia) : ESTILO_ORIGINAL.tipografia
  }
}

// ---------- Color y contraste (WCAG) ----------

type Rgb = [number, number, number]
const aRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const aHex = ([r, g, b]: Rgb): string => '#' + [r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')

/** Luminancia relativa (0 = negro, 1 = blanco). */
export function luminancia(hex: string): number {
  const lineal = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const [r, g, b] = aRgb(hex)
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b)
}

/** Contraste entre dos colores (1 a 21). 4,5 es lo mínimo para texto chico. */
export function contraste(a: string, b: string): number {
  const la = luminancia(a)
  const lb = luminancia(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Texto que se lee sobre un fondo de ese color: blanco u oscuro. */
export const textoSobre = (fondo: string): string => (contraste(fondo, '#ffffff') >= contraste(fondo, '#1a1a1a') ? '#ffffff' : '#1a1a1a')

/** Mezcla un color con otro (t = 0 → a, t = 1 → b). */
export function mezclar(a: string, b: string, t: number): string {
  const ra = aRgb(a)
  const rb = aRgb(b)
  return aHex([ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t, ra[2] + (rb[2] - ra[2]) * t])
}

/**
 * El color, oscurecido lo justo para que se lea como texto sobre `fondo` (contraste ≥ 4,5).
 * Un naranja o un amarillo claros quedan como un tono más profundo del mismo color.
 */
export function colorLegible(color: string, fondo = '#ffffff'): string {
  const hacia = luminancia(fondo) > 0.5 ? '#000000' : '#ffffff'
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const c = mezclar(color, hacia, t)
    if (contraste(c, fondo) >= 4.5) return c
  }
  return hacia
}

const distancia = (a: string, b: string): number => {
  const [x, y] = [aRgb(a), aRgb(b)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

/**
 * Colores de las series de los gráficos: la primera es el color de marca (legible sobre blanco);
 * las demás salen de la paleta base, salteando las que se confundirían con la primera.
 */
export function paletaDeSeries(color: string, base: readonly string[]): string[] {
  const principal = colorLegible(color)
  return [principal, ...base.filter((c) => distancia(c, principal) > 110)]
}

/** El color como rgba() con transparencia (para el velo sobre la foto del encabezado). */
export function conAlfa(hex: string, alfa: number): string {
  const [r, g, b] = aRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alfa})`
}

/** Color de fondo del encabezado según el estilo (con foto, el velo es de ese mismo color). */
export function fondoDelEncabezado(estilo: EstiloReporte): string {
  return estilo.encabezado === 'banda' ? estilo.color : estilo.encabezado === 'oscuro' ? estilo.colorOscuro : '#ffffff'
}

/** Tinta del texto oscuro de la hoja (la del encabezado clásico en automático). */
export const TINTA_HOJA = '#1f2a24'

/** Color de las letras del encabezado: el elegido o, en automático, el que mejor se lee. */
export function textoDelEncabezado(estilo: EstiloReporte): string {
  if (estilo.textoEncabezado) return estilo.textoEncabezado
  return estilo.encabezado === 'clasico' ? TINTA_HOJA : textoSobre(fondoDelEncabezado(estilo))
}

/** true si las letras elegidas casi no se leen sobre el fondo del encabezado (contraste menor a 3). */
export const textoEncabezadoSeLeePoco = (estilo: EstiloReporte): boolean =>
  estilo.textoEncabezado !== null && contraste(estilo.textoEncabezado, fondoDelEncabezado(estilo)) < 3
