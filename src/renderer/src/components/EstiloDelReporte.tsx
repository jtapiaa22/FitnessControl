// Configuración → "Estilo del reporte": colores de marca, encabezado, foto, logo de fondo,
// tipografía y pie, con una vista previa de la hoja que cambia en vivo.
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  COLORES_SUGERIDOS,
  ENCABEZADOS,
  ESTILO_ORIGINAL,
  LARGO_MAXIMO_PIE,
  OSCUROS_SUGERIDOS,
  TIPOGRAFIAS,
  paletaDeSeries,
  textoEncabezadoSeLeePoco,
  type EstiloReporte
} from '@shared/estiloReporte'
import { mensajeDeError } from '../errores'
import { useCambiosSinGuardar, useInterfaz } from '../interfaz'
import GraficoEvolucion, { SERIES } from './GraficoEvolucion'
import { EncabezadoHoja, PieHoja, atributosDeHoja, useLogoDeFondo } from './HojaMarca'

const TAMANO_MAXIMO_FOTO = 15_000_000

/** Achica la foto (máximo 1600 px de ancho) y la pasa a JPEG, para que el PDF no pese de más. */
async function achicarFoto(archivo: File): Promise<string> {
  const imagen = await createImageBitmap(archivo)
  const escala = Math.min(1, 1600 / imagen.width)
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.width * escala)
  lienzo.height = Math.round(imagen.height * escala)
  lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  imagen.close()
  return lienzo.toDataURL('image/jpeg', 0.8)
}

const iguales = (a: EstiloReporte, b: EstiloReporte) => JSON.stringify(a) === JSON.stringify(b)

// Datos de ejemplo para la vista previa (no son de ningún Alumno).
const EJEMPLO = [
  { n: 1, fecha: '2026-10-04', valor: 74.6 },
  { n: 2, fecha: '2026-10-18', valor: 73.9 },
  { n: 3, fecha: '2026-11-01', valor: 73.1 },
  { n: 4, fecha: '2026-11-15', valor: 72.4 }
]

// Zoom de la vista previa: "ajustar" (la hoja entera al ancho de la caja) o un porcentaje.
const ZOOMS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2]
const ZOOM_MINIMO = 0.5
const ZOOM_MAXIMO = 2
const ANCHO_HOJA = 794

export default function EstiloDelReporte() {
  // Datos que van en el encabezado (se cambian en "Tus datos").
  const [marca, setMarca] = useState<{ nombre: string; contacto: string; logo: string | null }>({ nombre: '', contacto: '', logo: null })
  const { nombre, contacto, logo } = marca
  const [guardado, setGuardado] = useState<EstiloReporte | null>(null)
  const [estilo, setEstilo] = useState<EstiloReporte>(ESTILO_ORIGINAL)
  const [error, setError] = useState<string | null>(null)
  const { avisar } = useInterfaz()
  const entradaFoto = useRef<HTMLInputElement>(null)
  const agua = useLogoDeFondo(estilo, logo)

  useEffect(() => {
    void window.api.configuracion.obtener().then((c) => {
      setGuardado(c.estiloReporte)
      setEstilo(c.estiloReporte)
      setMarca({ nombre: c.nombreInstructora ?? '', contacto: c.contacto ?? '', logo: c.logo })
    })
  }, [])

  // ---- Zoom de la vista previa ----
  const marco = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState<number | 'ajustar'>('ajustar')
  const [anchoMarco, setAnchoMarco] = useState(460)
  useEffect(() => {
    const el = marco.current
    if (!el) return
    const medir = () => setAnchoMarco(el.clientWidth)
    medir()
    const obs = new ResizeObserver(medir)
    obs.observe(el)
    return () => obs.disconnect()
  }, [guardado])
  // "Ajustar" vuelve al principio de la hoja (si no, queda donde se había bajado con zoom).
  useEffect(() => {
    if (zoom === 'ajustar') marco.current?.scrollTo({ top: 0, left: 0 })
  }, [zoom])
  const ajustado = Math.max(0.3, (anchoMarco - 24) / ANCHO_HOJA)
  const escala = zoom === 'ajustar' ? ajustado : zoom
  const acercar = (dir: 1 | -1) =>
    setZoom(() => {
      const siguiente = dir > 0 ? ZOOMS.find((z) => z > escala + 0.001) : [...ZOOMS].reverse().find((z) => z < escala - 0.001)
      return siguiente ?? (dir > 0 ? ZOOM_MAXIMO : ZOOM_MINIMO)
    })
  // Ctrl + rueda del mouse sobre la vista previa: acercar / alejar.
  useEffect(() => {
    const el = marco.current
    if (!el) return
    const rueda = (e: WheelEvent) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      acercar(e.deltaY < 0 ? 1 : -1)
    }
    el.addEventListener('wheel', rueda, { passive: false })
    return () => el.removeEventListener('wheel', rueda)
  })

  useCambiosSinGuardar(guardado !== null && !iguales(estilo, guardado))

  const cambiar = (cambios: Partial<EstiloReporte>) => setEstilo((e) => ({ ...e, ...cambios }))

  async function elegirFoto(e: ChangeEvent<HTMLInputElement>) {
    setError(null)
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    if (!archivo.type.startsWith('image/')) return setError('La foto tiene que ser una imagen (JPG o PNG).')
    if (archivo.size > TAMANO_MAXIMO_FOTO) return setError('La foto es muy pesada (máximo 15 MB).')
    try {
      cambiar({ fotoEncabezado: await achicarFoto(archivo) })
    } catch {
      setError('No se pudo abrir esa imagen. Probá con otra (JPG o PNG).')
    }
  }

  async function guardar() {
    try {
      const c = await window.api.configuracion.guardar({ estiloReporte: estilo })
      setGuardado(c.estiloReporte)
      setEstilo(c.estiloReporte)
      setError(null)
      avisar('Estilo del reporte guardado')
    } catch (err) {
      setError(mensajeDeError(err))
    }
  }

  if (!guardado) return null
  const atributos = atributosDeHoja(estilo)
  const sinFoto = estilo.encabezado === 'clasico'

  return (
    <fieldset className="estilo-reporte">
      <legend>Estilo del reporte</legend>
      <p className="tenue" style={{ marginTop: 0 }}>
        Hacé que el PDF se vea como tu marca. Los datos siempre quedan sobre blanco y fáciles de leer.
      </p>
      <div className="estilo-grilla">
        <div className="estilo-opciones">
          <div className="estilo-grupo">
            <span className="campo-etiqueta">Color principal</span>
            <Muestras colores={COLORES_SUGERIDOS} valor={estilo.color} alElegir={(color) => cambiar({ color })} nombre="Color principal" />
          </div>
          <div className="estilo-grupo">
            <span className="campo-etiqueta">Color oscuro (para el encabezado oscuro)</span>
            <Muestras colores={OSCUROS_SUGERIDOS} valor={estilo.colorOscuro} alElegir={(colorOscuro) => cambiar({ colorOscuro })} nombre="Color oscuro" />
          </div>

          <div className="estilo-grupo">
            <span className="campo-etiqueta">Encabezado</span>
            <div className="opciones-tarjeta" role="radiogroup" aria-label="Encabezado">
              {ENCABEZADOS.map((o) => (
                <label key={o.valor} className={`opcion-tarjeta${estilo.encabezado === o.valor ? ' elegida' : ''}`}>
                  <input type="radio" name="encabezado" checked={estilo.encabezado === o.valor} onChange={() => cambiar({ encabezado: o.valor })} />
                  <span className={`mini-encabezado ${o.valor}`} style={atributos.style} aria-hidden />
                  <span className="opcion-nombre">{o.nombre}</span>
                  <span className="opcion-descripcion">{o.descripcion}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="estilo-grupo">
            <span className="campo-etiqueta">Color de las letras del encabezado</span>
            <div className="muestras">
              <button
                type="button"
                className={`chip-automatico${estilo.textoEncabezado === null ? ' elegida' : ''}`}
                aria-pressed={estilo.textoEncabezado === null}
                onClick={() => cambiar({ textoEncabezado: null })}
              >
                Automático
              </button>
              <Muestras
                colores={['#ffffff', '#111111', estilo.color]}
                valor={estilo.textoEncabezado ?? ''}
                alElegir={(textoEncabezado) => cambiar({ textoEncabezado })}
                nombre="Color de las letras del encabezado"
                sinLibreElegido={estilo.textoEncabezado === null}
              />
            </div>
            {textoEncabezadoSeLeePoco(estilo) ? (
              <span className="aviso-opcion">Con este color las letras se leen poco sobre el encabezado. Probá con uno más claro u oscuro.</span>
            ) : (
              <span className="tenue nota-opcion">En automático, la app elige blanco u oscuro según el fondo.</span>
            )}
          </div>

          <div className="estilo-grupo">
            <span className="campo-etiqueta">Foto de fondo del encabezado</span>
            <div className="acciones">
              <button type="button" className="secundario chico" disabled={sinFoto} onClick={() => entradaFoto.current?.click()}>
                {estilo.fotoEncabezado ? 'Cambiar foto…' : 'Elegir foto…'}
              </button>
              {estilo.fotoEncabezado && (
                <button type="button" className="secundario chico" onClick={() => cambiar({ fotoEncabezado: null })}>
                  Quitar foto
                </button>
              )}
              <input ref={entradaFoto} type="file" accept="image/png,image/jpeg,image/webp" onChange={elegirFoto} hidden />
            </div>
            <span className="tenue nota-opcion">
              {sinFoto ? 'Disponible con el encabezado "Banda de color" u "Oscuro".' : 'Por ejemplo, una foto de tu gimnasio. Lleva un velo de color para que el texto se lea siempre.'}
            </span>
          </div>

          <label className={`check${logo ? '' : ' deshabilitada'}`}>
            <input type="checkbox" checked={estilo.logoDeFondo} disabled={!logo} onChange={(e) => cambiar({ logoDeFondo: e.target.checked })} />
            Logo tenue de fondo en la hoja
            {!logo && <span className="tenue nota-opcion">(primero cargá tu logo)</span>}
          </label>

          <div className="estilo-grupo">
            <span className="campo-etiqueta">Letra de los títulos</span>
            <div className="opciones-letra" role="radiogroup" aria-label="Letra de los títulos">
              {TIPOGRAFIAS.map((t) => (
                <label key={t.valor} className={`opcion-letra ${t.valor}${estilo.tipografia === t.valor ? ' elegida' : ''}`}>
                  <input type="radio" name="tipografia" checked={estilo.tipografia === t.valor} onChange={() => cambiar({ tipografia: t.valor })} />
                  {t.nombre}
                </label>
              ))}
            </div>
          </div>

          <label className="campo">
            <span className="campo-etiqueta">Pie de página (opcional)</span>
            <input
              value={estilo.pie ?? ''}
              maxLength={LARGO_MAXIMO_PIE}
              onChange={(e) => cambiar({ pie: e.target.value || null })}
              placeholder="Ej.: Av. Siempreviva 742 · @tugimnasio · #creatumejorversión"
            />
          </label>

          {error && <p className="error">{error}</p>}
          <div className="acciones">
            <button type="button" onClick={guardar} disabled={iguales(estilo, guardado)}>
              Guardar estilo
            </button>
            {!iguales(estilo, guardado) && (
              <button type="button" className="secundario" onClick={() => setEstilo(guardado)}>
                Deshacer cambios
              </button>
            )}
            {!iguales(estilo, ESTILO_ORIGINAL) && (
              <button type="button" className="enlace derecha" onClick={() => setEstilo(ESTILO_ORIGINAL)}>
                Volver al estilo original
              </button>
            )}
          </div>
        </div>

        <div className="estilo-vista" aria-label="Vista previa del reporte">
          <div className="vista-barra">
            <span className="campo-etiqueta">Vista previa</span>
            <div className="zoom" role="group" aria-label="Zoom de la vista previa">
              <button type="button" className="zoom-boton" onClick={() => acercar(-1)} disabled={escala <= ZOOM_MINIMO + 0.001} aria-label="Alejar" title="Alejar (Ctrl + rueda)">
                −
              </button>
              <span className="zoom-valor" aria-live="polite">
                {Math.round(escala * 100)} %
              </span>
              <button type="button" className="zoom-boton" onClick={() => acercar(1)} disabled={escala >= ZOOM_MAXIMO - 0.001} aria-label="Acercar" title="Acercar (Ctrl + rueda)">
                +
              </button>
              <button type="button" className={`zoom-ajustar${zoom === 'ajustar' ? ' elegido' : ''}`} onClick={() => {
                  setZoom('ajustar')
                  marco.current?.scrollTo({ top: 0, left: 0 })
                }}
                title="Ver la hoja entera desde arriba"
              >
                Ajustar
              </button>
            </div>
          </div>
          <div className={`estilo-vista-marco${zoom === 'ajustar' ? '' : ' con-zoom'}`} ref={marco}>
            <article className={`hoja${agua ? ' con-agua' : ''}`} {...atributos} style={{ ...atributos.style, ...agua, zoom: escala }}>
              <EncabezadoHoja estilo={estilo} logo={logo} nombre={nombre || 'Tu nombre'} contacto={contacto || null} alumno="Ana Pérez" detalle="Control 3 (01/11/2026) → Control 4 (15/11/2026)" />
              <div className="destacados">
                {[
                  ['Peso', '72,4', 'kg', 'baja', '-0,7 kg'],
                  ['Masa grasa', '19,8', 'kg', 'baja', '-0,5 kg'],
                  ['Músculo', '31,2', 'kg', 'sube', '+0,3 kg'],
                  ['Cintura', '78', 'cm', 'baja', '-2 cm']
                ].map(([n, v, u, c, d]) => (
                  <div key={n} className="destacado">
                    <div className="destacado-nombre">{n}</div>
                    <div className="destacado-valor">
                      {v} <span className="destacado-unidad">{u}</span>
                    </div>
                    <div className={`cambio ${c}`}>
                      <span className="flecha" aria-hidden>
                        {c === 'sube' ? '▲' : '▼'}
                      </span>
                      {d}
                    </div>
                  </div>
                ))}
              </div>
              <h2>Comparación</h2>
              <div className="tabla-scroll">
                <table className="tabla comparacion">
                  <thead>
                    <tr>
                      <th>Dato</th>
                      <th className="num">01/11/2026</th>
                      <th className="num">15/11/2026</th>
                      <th className="num">Diferencia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Peso', '73,1 kg', '72,4 kg', 'baja', '-0,7 kg'],
                      ['Grasa corporal', '28 %', '27,4 %', 'baja', '-0,6 %'],
                      ['Músculo', '30,9 kg', '31,2 kg', 'sube', '+0,3 kg'],
                      ['Cintura', '80 cm', '78 cm', 'baja', '-2 cm']
                    ].map(([d, a, b, c, dif]) => (
                      <tr key={d}>
                        <td>{d}</td>
                        <td className="num">{a}</td>
                        <td className="num">{b}</td>
                        <td className="num">
                          <span className={`cambio ${c}`}>
                            <span className="flecha" aria-hidden>
                              {c === 'sube' ? '▲' : '▼'}
                            </span>
                            {dif}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h2>Evolución</h2>
              <div className="hoja-graficos">
                <GraficoEvolucion
                  titulo="Peso"
                  unidad="kg"
                  decimales={1}
                  datos={EJEMPLO.map((p) => ({ n: p.n, fecha: p.fecha, peso: p.valor }))}
                  series={[{ clave: 'peso', nombre: 'Peso' }]}
                  marcar={[3, 4]}
                  ancho={714}
                  alto={190}
                  colores={paletaDeSeries(estilo.color, SERIES)}
                />
              </div>
              <section className="hoja-nota">
                <h2>Nota</h2>
                <p>¡Muy bien estas dos semanas! Seguimos con el mismo plan.</p>
              </section>
              <PieHoja estilo={estilo} fecha="15/11/2026" />
            </article>
          </div>
        </div>
      </div>
    </fieldset>
  )
}

/** Colores sugeridos + selector libre. */
function Muestras({
  colores,
  valor,
  alElegir,
  nombre,
  sinLibreElegido = false
}: {
  colores: readonly string[]
  valor: string
  alElegir: (c: string) => void
  nombre: string
  /** No marcar "Otro…" como elegido (por ejemplo, cuando está en "Automático"). */
  sinLibreElegido?: boolean
}) {
  // Sin repetidos (el color de marca puede coincidir con uno fijo).
  const unicos = [...new Set(colores.map((c) => c.toLowerCase()))]
  return (
    <div className="muestras" role="radiogroup" aria-label={nombre}>
      {unicos.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={valor === c}
          aria-label={c}
          className={`muestra${valor === c ? ' elegida' : ''}`}
          style={{ background: c }}
          onClick={() => alElegir(c)}
        />
      ))}
      <label className={`muestra-libre${unicos.includes(valor) || sinLibreElegido ? '' : ' elegida'}`} title="Elegir otro color">
        <input type="color" value={valor || '#ffffff'} onChange={(e) => alElegir(e.target.value)} aria-label={`${nombre}: otro color`} />
        Otro…
      </label>
    </div>
  )
}
