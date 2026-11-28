import { describe, expect, it } from 'vitest'
import { ESTILO_ORIGINAL, TINTA_HOJA, colorLegible, contraste, leerEstilo, paletaDeSeries, textoDelEncabezado, textoEncabezadoSeLeePoco, textoSobre } from './estiloReporte'

describe('leerEstilo', () => {
  it('sin nada guardado, el estilo original', () => {
    expect(leerEstilo(null)).toEqual(ESTILO_ORIGINAL)
    expect(leerEstilo('esto no es json')).toEqual(ESTILO_ORIGINAL)
  })

  it('conserva lo válido y descarta lo inválido', () => {
    const e = leerEstilo(JSON.stringify({ color: '#F26A1B', colorOscuro: 'rojo', encabezado: 'oscuro', tipografia: 'comic', logoDeFondo: 'si', pie: '  @mfcatamarca  ' }))
    expect(e).toEqual({ ...ESTILO_ORIGINAL, color: '#f26a1b', encabezado: 'oscuro', pie: '@mfcatamarca' })
  })

  it('solo acepta fotos como data URL de imagen y corta el pie largo', () => {
    expect(leerEstilo({ fotoEncabezado: 'C:\\foto.jpg' }).fotoEncabezado).toBeNull()
    expect(leerEstilo({ fotoEncabezado: 'data:image/jpeg;base64,AAA' }).fotoEncabezado).toBe('data:image/jpeg;base64,AAA')
    expect(leerEstilo({ pie: 'x'.repeat(500) }).pie).toHaveLength(120)
  })
})

describe('contraste', () => {
  it('blanco sobre negro es el máximo', () => {
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 0)
  })

  it('sobre un naranja de marca va texto oscuro; sobre negro, blanco', () => {
    expect(textoSobre('#ffb020')).toBe('#1a1a1a')
    expect(textoSobre('#111111')).toBe('#ffffff')
    expect(textoSobre('#2f6fde')).toBe('#ffffff')
  })

  it('un color claro se oscurece lo justo para leerse sobre blanco', () => {
    const naranja = colorLegible('#f26a1b')
    expect(contraste(naranja, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(colorLegible('#1c1c1e')).toBe('#1c1c1e') // ya se lee: no se toca
    expect(contraste(colorLegible('#ffff00'), '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })

  it('sobre un fondo oscuro, aclara en vez de oscurecer', () => {
    expect(contraste(colorLegible('#3a1f8a', '#111111'), '#111111')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('paletaDeSeries', () => {
  const base = ['#2a78d6', '#eb6834', '#1baf7a']
  it('la primera serie es el color de marca y saltea los parecidos', () => {
    const p = paletaDeSeries('#f26a1b', base)
    expect(p[0]).toBe(colorLegible('#f26a1b'))
    expect(p).not.toContain('#eb6834') // naranja de la base: se confundiría
    expect(p).toContain('#2a78d6')
  })
})

describe('letras del encabezado', () => {
  const oscuro = { ...ESTILO_ORIGINAL, encabezado: 'oscuro' as const, colorOscuro: '#111111' }

  it('en automático, la que mejor se lee según el fondo', () => {
    expect(textoDelEncabezado(oscuro)).toBe('#ffffff')
    expect(textoDelEncabezado({ ...ESTILO_ORIGINAL, encabezado: 'banda', color: '#ffd400' })).toBe('#1a1a1a')
    expect(textoDelEncabezado(ESTILO_ORIGINAL)).toBe(TINTA_HOJA)
  })

  it('respeta el color elegido y avisa si se lee poco', () => {
    expect(textoDelEncabezado({ ...oscuro, textoEncabezado: '#f26a1b' })).toBe('#f26a1b')
    expect(textoEncabezadoSeLeePoco({ ...oscuro, textoEncabezado: '#f26a1b' })).toBe(false)
    expect(textoEncabezadoSeLeePoco({ ...oscuro, textoEncabezado: '#222222' })).toBe(true)
    expect(textoEncabezadoSeLeePoco(oscuro)).toBe(false) // automático nunca avisa
  })

  it('se guarda solo si es un color válido', () => {
    expect(leerEstilo({ textoEncabezado: '#FFFFFF' }).textoEncabezado).toBe('#ffffff')
    expect(leerEstilo({ textoEncabezado: 'blanco' }).textoEncabezado).toBeNull()
  })
})

