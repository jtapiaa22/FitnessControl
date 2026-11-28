// Piezas de la hoja del Reporte que dependen del estilo de cada Instructora (estiloReporte.ts):
// las variables de color, el encabezado (clásico / banda / oscuro, con foto opcional),
// el logo tenue de fondo y el pie. Se usan en el Reporte y en la vista previa de Configuración.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { colorLegible, conAlfa, mezclar, textoDelEncabezado, textoSobre, type EstiloReporte } from '@shared/estiloReporte'
import { MARGEN_INFERIOR_PDF, MARGEN_PDF } from '@shared/piePdf'

/** Atributos para el <article className="hoja">: variables CSS de la marca, encabezado y tipografía. */
export function atributosDeHoja(estilo: EstiloReporte): { style: CSSProperties; 'data-encabezado': string; 'data-tipografia': string } {
  const variables: Record<string, string> = {
    // Para texto y detalles chicos sobre blanco: siempre con contraste suficiente.
    '--marca': colorLegible(estilo.color),
    // Para superficies (franja, líneas): el color tal cual lo eligió.
    '--marca-fondo': estilo.color,
    '--marca-texto': textoSobre(estilo.color),
    '--marca-suave': mezclar(estilo.color, '#ffffff', 0.92),
    '--marca-borde': mezclar(estilo.color, '#ffffff', 0.7),
    '--marca-oscuro': estilo.colorOscuro,
    '--marca-oscuro-texto': textoSobre(estilo.colorOscuro),
    '--marca-sobre-oscuro': colorLegible(estilo.color, estilo.colorOscuro),
    // Letras del encabezado: las que eligió o, en automático, las que mejor se leen.
    '--encabezado-texto': textoDelEncabezado(estilo),
    // Los puntos de la figura del cuerpo usan --acento.
    '--acento': colorLegible(estilo.color)
  }
  return { style: variables as CSSProperties, 'data-encabezado': estilo.encabezado, 'data-tipografia': estilo.tipografia }
}

/** Fondo del encabezado: la foto con un velo de color encima, para que el texto se lea siempre. */
function fondoDelEncabezado(estilo: EstiloReporte): CSSProperties | undefined {
  if (!estilo.fotoEncabezado || estilo.encabezado === 'clasico') return undefined
  const velo = estilo.encabezado === 'banda' ? conAlfa(estilo.color, 0.84) : conAlfa(estilo.colorOscuro, 0.8)
  return { backgroundImage: `linear-gradient(${velo}, ${velo}), url("${estilo.fotoEncabezado}")` }
}

export function EncabezadoHoja({
  estilo,
  logo,
  nombre,
  contacto,
  alumno,
  detalle
}: {
  estilo: EstiloReporte
  logo: string | null
  nombre: string | null
  contacto: string | null
  alumno: string
  detalle: ReactNode
}) {
  const fondo = fondoDelEncabezado(estilo)
  return (
    <header className={`hoja-encabezado${fondo ? ' con-foto' : ''}`} style={fondo}>
      <div className="hoja-marca">
        {logo && <img src={logo} alt="" className="hoja-logo" />}
        <div>
          <div className="hoja-instructora">{nombre ?? ''}</div>
          {contacto && <div className="tenue">{contacto}</div>}
        </div>
      </div>
      <div className="hoja-titulo">
        <div className="hoja-etiqueta">Reporte de progreso</div>
        <div className="hoja-alumno">{alumno}</div>
        <div className="tenue">{detalle}</div>
      </div>
    </header>
  )
}

// Área imprimible de una página A4 con los márgenes del PDF (piePdf.ts), en px a 96 ppp:
// A4 = 793,7 × 1122,5 px; 0,4" a los costados y arriba, 0,65" abajo (lugar para el pie de cada hoja).
// La baldosa del logo de fondo mide exactamente eso: repetida hacia abajo, cae centrada en cada página.
const PX = 96
export const ANCHO_PAGINA = 793.7 - 2 * MARGEN_PDF * PX
export const ALTO_PAGINA = 1122.52 - (MARGEN_PDF + MARGEN_INFERIOR_PDF) * PX

/**
 * Logo muy tenue de fondo, centrado en cada página del PDF: devuelve las propiedades de fondo
 * para la hoja (una baldosa del alto de una página, repetida hacia abajo). null si no corresponde.
 */
export function useLogoDeFondo(estilo: EstiloReporte, logo: string | null): CSSProperties | null {
  const activo = estilo.logoDeFondo && !!logo
  const [baldosa, setBaldosa] = useState<string | null>(null)
  useEffect(() => {
    if (!activo || !logo) return setBaldosa(null)
    let vigente = true
    const imagen = new Image()
    imagen.onload = () => {
      const escala = 2 // nitidez al imprimir
      const lienzo = document.createElement('canvas')
      lienzo.width = Math.round(ANCHO_PAGINA * escala)
      lienzo.height = Math.round(ALTO_PAGINA * escala)
      const ctx = lienzo.getContext('2d')!
      // El logo entra en un recuadro de 60 % del ancho, en el centro de la página.
      const lado = ANCHO_PAGINA * 0.6 * escala
      const f = Math.min(lado / imagen.width, lado / imagen.height)
      const [w, h] = [imagen.width * f, imagen.height * f]
      ctx.globalAlpha = 0.045
      ctx.drawImage(imagen, (lienzo.width - w) / 2, (lienzo.height - h) / 2, w, h)
      if (vigente) setBaldosa(lienzo.toDataURL('image/png'))
    }
    imagen.src = logo
    return () => {
      vigente = false
    }
  }, [activo, logo])
  if (!activo || !baldosa) return null
  return { backgroundImage: `url("${baldosa}")`, backgroundSize: `${ANCHO_PAGINA}px ${ALTO_PAGINA}px` }
}

export function PieHoja({ estilo, fecha }: { estilo: EstiloReporte; fecha: string }) {
  return (
    <footer className="hoja-pie">
      <span className="hoja-pie-propio">{estilo.pie ?? ''}</span>
      <span>Generado el {fecha}</span>
    </footer>
  )
}
