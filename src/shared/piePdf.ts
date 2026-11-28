// Pie de página del PDF del Reporte: se repite abajo en cada hoja, con el texto propio de la
// Instructora a la izquierda y "Generado el … · Página X de Y" a la derecha.
// Es la plantilla que usa Chromium al imprimir (printToPDF → footerTemplate): HTML suelto con
// estilos en línea; las clases pageNumber y totalPages las completa Chromium.

/** Margen inferior del PDF en pulgadas: deja lugar para el pie. */
export const MARGEN_INFERIOR_PDF = 0.65
/** Márgenes de arriba y de los costados del PDF, en pulgadas. */
export const MARGEN_PDF = 0.4

const escapar = (texto: string): string =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function plantillaPieDePagina({ pie, color, fecha }: { pie: string | null; color: string; fecha: string }): string {
  const fuente = "font-family: 'Segoe UI', system-ui, sans-serif; font-size: 8pt; line-height: 1.2;"
  const izquierda = pie ? `<span style="color: ${escapar(color)}; font-weight: 600;">${escapar(pie)}</span>` : '<span></span>'
  return (
    `<div style="${fuente} width: 100%; margin: 0 ${MARGEN_PDF}in; padding-top: 6px; border-top: 1px solid #dde5e0;` +
    ` display: flex; justify-content: space-between; gap: 16px; color: #6b7a72; -webkit-print-color-adjust: exact;">` +
    izquierda +
    `<span style="white-space: nowrap;">Generado el ${escapar(fecha)} · Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>` +
    `</div>`
  )
}
