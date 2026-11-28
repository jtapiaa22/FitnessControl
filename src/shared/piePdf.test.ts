import { describe, expect, it } from 'vitest'
import { plantillaPieDePagina } from './piePdf'

describe('plantillaPieDePagina', () => {
  it('lleva el texto propio, la fecha y el número de página que completa Chromium', () => {
    const html = plantillaPieDePagina({ pie: '#creatumejorversión · Av. Galíndez 675', color: '#c2410c', fecha: '28/11/2026' })
    expect(html).toContain('#creatumejorversión · Av. Galíndez 675')
    expect(html).toContain('color: #c2410c')
    expect(html).toContain('Generado el 28/11/2026')
    expect(html).toContain('<span class="pageNumber"></span> de <span class="totalPages"></span>')
  })

  it('sin texto propio, solo la fecha y la página', () => {
    const html = plantillaPieDePagina({ pie: null, color: '#1a9e6b', fecha: '28/11/2026' })
    expect(html).toContain('<span></span><span style="white-space: nowrap;">Generado') // nada a la izquierda
  })

  it('escapa lo que escribe la Instructora (no se puede meter HTML)', () => {
    const html = plantillaPieDePagina({ pie: '<b>Gym & Co</b>', color: '#000000', fecha: '01/01/2027' })
    expect(html).toContain('&lt;b&gt;Gym &amp; Co&lt;/b&gt;')
    expect(html).not.toContain('<b>')
  })
})
