import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { masaGrasaKg } from '@shared/calculos'
import { compararControles, type FilaComparacion } from '@shared/comparacion'
import { ETIQUETA_CAMPO, GRUPOS_CAMPOS } from '@shared/etiquetas'
import { formatearFecha, formatearNumero, hoyLocal } from '@shared/formato'
import { CAMPOS_REPORTE, camposPorDefecto, type Alumno, type CampoReporte, type Configuracion, type Control, type ReporteGuardado } from '@shared/tipos'
import AccionesReporte from '../components/AccionesReporte'
import FiguraMedidas from '../components/FiguraMedidas'
import { mensajeDeError } from '../errores'
import { useInterfaz } from '../interfaz'
import GraficoEvolucion, { SERIES, type Serie } from '../components/GraficoEvolucion'
import { EncabezadoHoja, PieHoja, atributosDeHoja, useLogoDeFondo } from '../components/HojaMarca'
import { ESTILO_ORIGINAL, paletaDeSeries } from '@shared/estiloReporte'
import TablaComparacion from '../components/TablaComparacion'

/** Medidas con cinta: si se eligió alguna, el Reporte muestra las siluetas. */
const MEDIDAS: CampoReporte[] = ['pecho', 'cintura', 'cadera', 'muslo', 'brazoRelajado', 'brazoContraido']

/** Datos destacados arriba del Reporte, si están elegidos. */
const DESTACADOS: CampoReporte[] = ['peso', 'masaGrasa', 'musculo', 'cintura']

/** Ancho de la hoja A4 en pantalla (96 ppp). */
const ANCHO_HOJA = 794

/** Ancho útil de una hoja A4 con márgenes de 0,4": unos 715 px. */
const ANCHO_GRAFICO = 700

/**
 * Reporte en PDF para el Alumno: la Instructora elige qué datos van y escribe
 * una nota; la vista previa es exactamente lo que se imprime.
 * Ruta: /alumnos/:id/reporte?base=&actual=
 */
export default function Reporte() {
  const { id } = useParams() as { id: string }
  const [params] = useSearchParams()
  const [alumno, setAlumno] = useState<Alumno | null>(null)
  const [controles, setControles] = useState<Control[] | null>(null)
  const [config, setConfig] = useState<Configuracion | null>(null)
  const [campos, setCampos] = useState<CampoReporte[]>([...CAMPOS_REPORTE])
  const [nota, setNota] = useState('')
  const [estado, setEstado] = useState<{ tipo: 'ok'; reporte: ReporteGuardado; reemplazado: boolean } | { tipo: 'error'; mensaje: string } | null>(null)
  // Reporte ya generado para este mismo par de Controles (se reemplaza al volver a generarlo).
  const [previo, setPrevio] = useState<ReporteGuardado | null>(null)
  const [generando, setGenerando] = useState(false)
  const { avisar } = useInterfaz()
  // Logo tenue de fondo (si lo eligió): un hook, así que va antes de cualquier return.
  const agua = useLogoDeFondo(config?.estiloReporte ?? ESTILO_ORIGINAL, config?.logo ?? null)
  // La vista previa se achica para entrar en la ventana; el PDF siempre sale en tamaño real.
  const contenedor = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  useEffect(() => {
    const el = contenedor.current
    if (!el) return
    const medir = () => setEscala(Math.min(1, el.clientWidth / ANCHO_HOJA))
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    medir()
    return () => observador.disconnect()
  }, [alumno, controles, config])

  useEffect(() => {
    Promise.all([window.api.alumnos.obtener(id), window.api.controles.listarPorAlumno(id), window.api.configuracion.obtener()]).then(
      ([a, c, cfg]) => {
        setAlumno(a)
        setControles(c)
        setConfig(cfg)
        // Arranca con la selección que ella guardó como predeterminada;
        // si no guardó ninguna, todo menos lo que marcó "solo vos".
        setCampos(cfg.seleccionReporte ?? camposPorDefecto(cfg.datosPrivados))
      }
    )
  }, [id])

  const n = controles?.length ?? 0
  const indiceBase = Math.min(Math.max(Number(params.get('base') ?? n - 1), 1), n) - 1
  const indiceActual = Math.min(Math.max(Number(params.get('actual') ?? n), 1), n) - 1
  const base = controles?.[indiceBase]
  const actual = controles?.[indiceActual]

  useEffect(() => {
    setNota(actual?.notaReporte ?? '')
  }, [actual?.id])

  useEffect(() => {
    if (!base || !actual) return
    setEstado(null)
    window.api.reporte.historial(id).then((h) => {
      const r = h.find((x) => x.controlBaseId === base.id && x.controlActualId === actual.id) ?? null
      setPrevio(r)
      if (r) setCampos(r.campos)
    })
  }, [id, base?.id, actual?.id])

  const filas = useMemo(() => (base && actual ? compararControles(base, actual) : []), [base, actual])
  const datos = useMemo(
    () =>
      (controles ?? []).slice(0, indiceActual + 1).map((c, i) => ({
        n: i + 1,
        fecha: c.fecha,
        peso: c.pesoKg,
        masaGrasa: masaGrasaKg(c.pesoKg, c.grasaPct),
        musculo: c.musculoKg,
        pecho: c.pechoCm,
        cintura: c.cinturaCm,
        cadera: c.caderaCm
      })),
    [controles, indiceActual]
  )

  if (!alumno || !controles || !config) return <p className="tenue">Cargando…</p>
  if (!base || !actual || n < 2) {
    return (
      <section>
        <Link to={`/alumnos/${id}`} className="volver">
          ← {alumno.nombre}
        </Link>
        <p className="tenue">Hacen falta al menos dos controles para armar un reporte.</p>
      </section>
    )
  }

  const alternar = (campo: CampoReporte) =>
    setCampos((prev) => (prev.includes(campo) ? prev.filter((c) => c !== campo) : CAMPOS_REPORTE.filter((c) => c === campo || prev.includes(c))))

  /** Marca o desmarca todos los datos de un grupo (Balanza / Medidas). */
  const alternarGrupo = (grupo: readonly CampoReporte[]) =>
    setCampos((prev) => {
      const todos = grupo.every((c) => prev.includes(c))
      return CAMPOS_REPORTE.filter((c) => (grupo.includes(c) ? !todos : prev.includes(c)))
    })

  const predeterminada = config.seleccionReporte ?? camposPorDefecto(config.datosPrivados)
  // Estilo de la hoja que eligió la Instructora (colores, encabezado, tipografía, pie).
  const estilo = config.estiloReporte
  const atributos = atributosDeHoja(estilo)
  const colores = paletaDeSeries(estilo.color, SERIES)
  const esLaGuardada = predeterminada.length === campos.length && predeterminada.every((c) => campos.includes(c))

  async function guardarSeleccion() {
    try {
      setConfig(await window.api.configuracion.guardar({ seleccionReporte: campos }))
      avisar('Selección guardada: los próximos reportes arrancan así')
    } catch (e) {
      setEstado({ tipo: 'error', mensaje: mensajeDeError(e) })
    }
  }

  async function guardarPdf() {
    if (!alumno || !actual) return
    setGenerando(true)
    setEstado(null)
    try {
      // Se guardan la nota (con el Control) y la selección usada (con el Alumno, como historial).
      await window.api.controles.actualizar(actual.id, { notaReporte: nota.trim() || null })
      await window.api.alumnos.actualizar(alumno.id, { camposReporte: campos })
      const resultado = await window.api.reporte.guardarPdf({
        alumnoId: alumno.id,
        controlBaseId: base!.id,
        controlActualId: actual.id,
        campos,
        nota: nota.trim() || null,
        nombreSugerido: `Reporte ${alumno.nombre} ${base!.fecha} a ${actual.fecha}`
      })
      if (resultado) {
        setEstado({ tipo: 'ok', ...resultado })
        setPrevio(resultado.reporte)
      }
    } catch (e) {
      setEstado({ tipo: 'error', mensaje: mensajeDeError(e) })
    } finally {
      setGenerando(false)
    }
  }

  const elegidos = (series: (Serie & { campo: CampoReporte })[]) => series.filter((s) => campos.includes(s.campo))
  const seriesComposicion = elegidos([
    { clave: 'masaGrasa', nombre: 'Masa grasa', campo: 'masaGrasa' },
    { clave: 'musculo', nombre: 'Músculo', campo: 'musculo' }
  ])
  const seriesMedidas = elegidos([
    { clave: 'pecho', nombre: 'Pecho', campo: 'pecho' },
    { clave: 'cintura', nombre: 'Cintura', campo: 'cintura' },
    { clave: 'cadera', nombre: 'Cadera', campo: 'cadera' }
  ])
  const marcar = [indiceBase + 1, indiceActual + 1]

  return (
    <div className="pantalla-reporte">
      <aside className="panel-reporte">
        <Link to={`/alumnos/${id}/comparar?base=${indiceBase + 1}&actual=${indiceActual + 1}`} className="volver">
          ← Comparación
        </Link>
        <h1>Reporte</h1>
        {!config.nombreInstructora && (
          <p className="nota-config">
            Todavía no cargaste tu nombre ni tu logo. <Link to="/configuracion/datos">Configurar</Link>
          </p>
        )}
        <div className="grupos">
        {GRUPOS_CAMPOS.map((g) => (
          <fieldset key={g.titulo}>
            <legend className="leyenda-grupo">
              {g.titulo}
              <button type="button" className="enlace" onClick={() => alternarGrupo(g.campos)}>
                {g.campos.every((c) => campos.includes(c)) ? 'Desmarcar todos' : 'Marcar todos'}
              </button>
            </legend>
            {g.campos.map((c) => (
              <label key={c} className="check">
                <input type="checkbox" checked={campos.includes(c)} onChange={() => alternar(c)} />
                {ETIQUETA_CAMPO[c].nombre}
                {config.datosPrivados.includes(c) && <span className="etiqueta gris privado">solo vos</span>}
              </label>
            ))}
          </fieldset>
        ))}
        </div>
        <div className="guardar-seleccion">
          {esLaGuardada ? (
            <span className="tenue">✓ Es tu selección guardada</span>
          ) : (
            <>
              <button type="button" className="secundario chico" onClick={guardarSeleccion}>
                Guardar selección
              </button>
              <span className="tenue">para que los próximos reportes arranquen así</span>
            </>
          )}
        </div>
        <label className="campo">
          <span className="campo-etiqueta">Nota para {alumno.nombre.split(' ')[0]}</span>
          <textarea rows={5} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: ¡Muy bien esta semana! Seguimos con…" />
        </label>
        {previo && estado?.tipo !== 'ok' && (
          <p className="nota-config">
            Ya generaste un reporte de esta comparación el {new Date(previo.actualizadoEn).toLocaleDateString('es-AR')}. Al generarlo de nuevo se
            reemplaza el mismo archivo.
          </p>
        )}
        <button onClick={guardarPdf} disabled={generando}>
          {generando ? 'Generando…' : previo ? 'Volver a generar PDF' : 'Guardar PDF'}
        </button>
        {estado?.tipo === 'ok' && (
          <div className="resultado">
            <span>{estado.reemplazado ? 'PDF reemplazado.' : 'PDF guardado.'}</span>
            <AccionesReporte reporte={estado.reporte} nombreAlumno={alumno.nombre} compacto />
          </div>
        )}
        {previo && estado?.tipo !== 'ok' && <AccionesReporte reporte={previo} nombreAlumno={alumno.nombre} compacto />}
        {estado?.tipo === 'error' && <p className="error">{estado.mensaje}</p>}
      </aside>

      <div className="vista-previa" ref={contenedor}>
      <article className={`hoja${agua ? ' con-agua' : ''}`} {...atributos} style={{ ...atributos.style, ...agua, zoom: escala }}>
        <EncabezadoHoja
          estilo={estilo}
          logo={config.logo}
          nombre={config.nombreInstructora}
          contacto={config.contacto}
          alumno={alumno.nombre}
          detalle={`Control ${indiceBase + 1} (${formatearFecha(base.fecha)}) → Control ${indiceActual + 1} (${formatearFecha(actual.fecha)})`}
        />

        <Destacados filas={filas} campos={campos} />

        <h2>Comparación</h2>
        <TablaComparacion filas={filas} base={base} actual={actual} campos={campos} enReporte />

        {MEDIDAS.some((m) => campos.includes(m)) && (
          <>
            <h2>Medidas en el cuerpo</h2>
            <div className="figuras">
              <FiguraMedidas titulo={`Control ${indiceBase + 1} · ${formatearFecha(base.fecha)}`} control={base} sexo={alumno.sexo} campos={campos} paraImprimir />
              <FiguraMedidas
                titulo={`Control ${indiceActual + 1} · ${formatearFecha(actual.fecha)}`}
                control={actual}
                sexo={alumno.sexo}
                filas={filas}
                campos={campos}
                paraImprimir
              />
            </div>
          </>
        )}

        {(campos.includes('peso') || seriesComposicion.length > 0 || seriesMedidas.length > 0) && <h2>Evolución</h2>}
        <div className="hoja-graficos">
          {campos.includes('peso') && (
            <GraficoEvolucion titulo="Peso" unidad="kg" decimales={2} datos={datos} series={[{ clave: 'peso', nombre: 'Peso' }]} marcar={marcar} ancho={ANCHO_GRAFICO} colores={colores} alto={200} />
          )}
          {seriesComposicion.length > 0 && (
            <GraficoEvolucion titulo="Masa grasa y músculo" unidad="kg" decimales={2} datos={datos} series={seriesComposicion} marcar={marcar} ancho={ANCHO_GRAFICO} colores={colores} alto={210} />
          )}
          {seriesMedidas.length > 0 && (
            <GraficoEvolucion titulo="Medidas" unidad="cm" datos={datos} series={seriesMedidas} marcar={marcar} ancho={ANCHO_GRAFICO} colores={colores} alto={210} />
          )}
        </div>

        {nota.trim() && (
          <section className="hoja-nota">
            <h2>Nota</h2>
            <p>{nota.trim()}</p>
          </section>
        )}

        <PieHoja estilo={estilo} fecha={formatearFecha(hoyLocal())} />
      </article>
      </div>
    </div>
  )
}

/** Hasta 4 números grandes con su diferencia, para leer de un vistazo. */
function Destacados({ filas, campos }: { filas: FilaComparacion[]; campos: CampoReporte[] }) {
  const elegidas = DESTACADOS.filter((c) => campos.includes(c))
    .map((c) => filas.find((f) => f.campo === c && f.actual !== null))
    .filter((f): f is FilaComparacion => f !== undefined)
  if (elegidas.length === 0) return null
  return (
    <div className="destacados">
      {elegidas.map((f) => {
        const { nombre, unidad, decimales } = ETIQUETA_CAMPO[f.campo]
        return (
          <div key={f.campo} className="destacado">
            <div className="destacado-nombre">{nombre}</div>
            <div className="destacado-valor">
              {formatearNumero(f.actual, decimales)} <span className="destacado-unidad">{unidad}</span>
            </div>
            {f.diferencia !== null && (
              <div className={`cambio ${f.cambio}`}>
                <span className="flecha" aria-hidden>
                  {f.cambio === 'sube' ? '▲' : f.cambio === 'baja' ? '▼' : '='}
                </span>
                {f.diferencia > 0 ? '+' : ''}
                {formatearNumero(f.diferencia, decimales)} {unidad}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
