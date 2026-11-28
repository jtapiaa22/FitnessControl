import { useEffect, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { coincideBusqueda } from '@shared/busqueda'
import { estadoDeControl } from '@shared/controlPendiente'
import { formatearFecha, hoyLocal } from '@shared/formato'
import { ORDENES, ordenarAlumnos, type OrdenAlumnos } from '@shared/orden'
import type { AlumnoConResumen, Turno } from '@shared/tipos'
import EstadoControl from '../components/EstadoControl'
import TurnosDelAlumno from '../components/TurnosDelAlumno'
import { mensajeDeError } from '../errores'
import { useCambiosSinGuardar, useInterfaz } from '../interfaz'

// El orden y el turno elegidos se recuerdan entre una vez y otra.
const CLAVE_ORDEN = 'fitness-control:orden-alumnos'
const CLAVE_TURNO = 'fitness-control:turno-alumnos'
const ordenGuardado = (): OrdenAlumnos => {
  const v = localStorage.getItem(CLAVE_ORDEN)
  return ORDENES.some((o) => o.valor === v) ? (v as OrdenAlumnos) : 'nombre'
}

/** Qué turno se está mirando: todos, los que no tienen turno, o el id de un Turno. */
type FiltroTurno = 'todos' | 'sin-turno' | string

/** Fecha local (dd/mm/aaaa) de un momento ISO, como la del alta del Alumno. */
const fechaDeAlta = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState<AlumnoConResumen[]>([])
  const [turnos, setTurnos] = useState<Turno[]>([])
  const [verArchivados, setVerArchivados] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [orden, setOrden] = useState<OrdenAlumnos>(ordenGuardado)
  const [filtro, setFiltro] = useState<FiltroTurno>(() => localStorage.getItem(CLAVE_TURNO) ?? 'todos')
  // Escribiendo el nombre de un turno nuevo o el nuevo nombre del elegido.
  const [escribiendo, setEscribiendo] = useState<{ modo: 'nuevo' | 'renombrar'; texto: string } | null>(null)
  // Tildando qué Alumnos van al turno elegido: los ids tildados (null = no se está tildando).
  const [tildados, setTildados] = useState<Set<string> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { avisar, confirmar } = useInterfaz()
  const navegar = useNavigate()

  const cargar = () =>
    Promise.all([window.api.alumnos.listar({ incluirArchivados: verArchivados }), window.api.turnos.listar()])
      .then(([a, t]) => {
        setAlumnos(a)
        setTurnos(t)
      })
      .catch((e: Error) => setError(mensajeDeError(e)))

  useEffect(() => {
    void cargar()
  }, [verArchivados])

  const turno = turnos.find((t) => t.id === filtro) ?? null
  // Si el turno guardado ya no existe (lo borró), se vuelve a "Todos".
  const filtroValido: FiltroTurno = filtro === 'todos' || filtro === 'sin-turno' || turno ? filtro : 'todos'

  const elegirFiltro = (nuevo: FiltroTurno) => {
    setFiltro(nuevo)
    setEscribiendo(null)
    localStorage.setItem(CLAVE_TURNO, nuevo)
  }

  const cambiarOrden = (nuevo: OrdenAlumnos) => {
    setOrden(nuevo)
    localStorage.setItem(CLAVE_ORDEN, nuevo)
  }

  // ---- Turnos ----
  const miembrosOriginales = (turnoId: string) => alumnos.filter((a) => a.turnoIds.includes(turnoId)).map((a) => a.id)
  const huboCambios =
    tildados !== null && turno !== null && (tildados.size !== miembrosOriginales(turno.id).length || miembrosOriginales(turno.id).some((id) => !tildados.has(id)))
  useCambiosSinGuardar(huboCambios)

  const empezarATildar = (t: Turno) => setTildados(new Set(miembrosOriginales(t.id)))

  async function guardarNombre() {
    if (!escribiendo) return
    try {
      if (escribiendo.modo === 'nuevo') {
        const nuevo = await window.api.turnos.crear(escribiendo.texto)
        await cargar()
        elegirFiltro(nuevo.id)
        // Recién creado: ya se pasa a tildar quiénes vienen.
        setTildados(new Set())
        avisar(`Turno "${nuevo.nombre}" creado: tildá quiénes vienen`)
      } else if (turno) {
        const renombrado = await window.api.turnos.renombrar(turno.id, escribiendo.texto)
        await cargar()
        setEscribiendo(null)
        avisar(`Turno renombrado a "${renombrado.nombre}"`)
      }
      setError(null)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  const teclaNombre = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') void guardarNombre()
    if (e.key === 'Escape') {
      setEscribiendo(null)
      setError(null)
    }
  }

  async function guardarTildados() {
    if (!turno || !tildados) return
    try {
      await window.api.turnos.definirAlumnos(turno.id, [...tildados])
      await cargar()
      setTildados(null)
      avisar(`Turno "${turno.nombre}" guardado`)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  async function eliminarTurno() {
    if (!turno) return
    const ok = await confirmar({
      titulo: `¿Eliminar el turno "${turno.nombre}"?`,
      mensaje: 'Los alumnos no se borran: solo dejan de estar en este turno.',
      confirmar: 'Eliminar turno',
      peligro: true
    })
    if (!ok) return
    try {
      await window.api.turnos.eliminar(turno.id)
      elegirFiltro('todos')
      await cargar()
      avisar('Turno eliminado')
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  const alternarTildado = (id: string) =>
    setTildados((prev) => {
      const s = new Set(prev)
      if (s.has(id)) s.delete(id)
      else s.add(id)
      return s
    })

  // ---- Lista ----
  const hoy = hoyLocal()
  const delFiltro = (a: AlumnoConResumen) =>
    tildados !== null || filtroValido === 'todos' ? true : filtroValido === 'sin-turno' ? a.turnoIds.length === 0 : a.turnoIds.includes(filtroValido)
  const visibles = ordenarAlumnos(
    alumnos.filter((a) => coincideBusqueda(a.nombre, busqueda) && delFiltro(a) && (tildados === null || !a.archivado)),
    orden,
    hoy
  )
  const conAlta = orden === 'agregados'
  const cuantos = (f: FiltroTurno) =>
    alumnos.filter((a) => (f === 'todos' ? true : f === 'sin-turno' ? a.turnoIds.length === 0 : a.turnoIds.includes(f))).length

  const vacio =
    alumnos.length === 0
      ? 'Todavía no hay alumnos cargados.'
      : busqueda
        ? 'Ningún alumno coincide con la búsqueda.'
        : filtroValido === 'sin-turno'
          ? 'Todos los alumnos tienen turno.'
          : turno
            ? `Todavía no hay alumnos en el turno "${turno.nombre}".`
            : 'Ningún alumno para mostrar.'

  return (
    <section>
      <div className="encabezado">
        <h1>Alumnos</h1>
        <Link className="boton" to="/alumnos/nuevo">
          + Nuevo alumno
        </Link>
      </div>

      <div className="turnos-barra" role="tablist" aria-label="Turnos">
        <span className="turnos-titulo">Turnos</span>
        {[{ id: 'todos', nombre: 'Todos' }, ...turnos, ...(turnos.length > 0 ? [{ id: 'sin-turno', nombre: 'Sin turno' }] : [])].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={filtroValido === t.id}
            className={`chip-turno${filtroValido === t.id ? ' elegido' : ''}${t.id === 'sin-turno' ? ' sin-turno' : ''}`}
            disabled={tildados !== null}
            onClick={() => elegirFiltro(t.id)}
          >
            {t.nombre} <span className="chip-cuenta">{cuantos(t.id)}</span>
          </button>
        ))}
        {escribiendo?.modo === 'nuevo' ? (
          <span className="turno-escribir">
            <input
              autoFocus
              value={escribiendo.texto}
              onChange={(e) => setEscribiendo({ modo: 'nuevo', texto: e.target.value })}
              onKeyDown={teclaNombre}
              placeholder='Ej.: 7:00 hs", "turno tarde"'
              aria-label="Nombre del turno nuevo"
            />
            <button type="button" className="chico" onClick={guardarNombre}>
              Crear
            </button>
            <button type="button" className="secundario chico" onClick={() => (setEscribiendo(null), setError(null))}>
              Cancelar
            </button>
          </span>
        ) : (
          tildados === null && (
            <button type="button" className="chip-turno nuevo" onClick={() => setEscribiendo({ modo: 'nuevo', texto: '' })}>
              + Turno
            </button>
          )
        )}
      </div>

      {turno && tildados === null && (
        <div className="turno-acciones">
          {escribiendo?.modo === 'renombrar' ? (
            <span className="turno-escribir">
              <input
                autoFocus
                value={escribiendo.texto}
                onChange={(e) => setEscribiendo({ modo: 'renombrar', texto: e.target.value })}
                onKeyDown={teclaNombre}
                aria-label="Nuevo nombre del turno"
              />
              <button type="button" className="chico" onClick={guardarNombre}>
                Guardar nombre
              </button>
              <button type="button" className="secundario chico" onClick={() => (setEscribiendo(null), setError(null))}>
                Cancelar
              </button>
            </span>
          ) : (
            <>
              <button type="button" className="chico" onClick={() => empezarATildar(turno)}>
                Elegir alumnos del turno
              </button>
              <button type="button" className="secundario chico" onClick={() => setEscribiendo({ modo: 'renombrar', texto: turno.nombre })}>
                Renombrar
              </button>
              <button type="button" className="enlace peligro-texto" onClick={eliminarTurno}>
                Eliminar turno
              </button>
            </>
          )}
        </div>
      )}

      {turno && tildados !== null && (
        <div className="turno-tildando" role="region" aria-label="Elegir alumnos del turno">
          <span>
            Tildá los alumnos que vienen al turno <b>{turno.nombre}</b>
            <span className="tenue"> · {tildados.size} elegidos</span>
          </span>
          <span className="acciones">
            <button type="button" className="enlace" onClick={() => setTildados(new Set(visibles.map((a) => a.id)))}>
              Marcar todos
            </button>
            <button type="button" className="enlace" onClick={() => setTildados(new Set())}>
              Ninguno
            </button>
            <button type="button" className="secundario chico" onClick={() => setTildados(null)}>
              Cancelar
            </button>
            <button type="button" className="chico" onClick={guardarTildados}>
              Guardar turno
            </button>
          </span>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <div className="fila">
        <input placeholder="Buscar por nombre" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <label className="check">
          Ordenar por
          <select value={orden} onChange={(e) => cambiarOrden(e.target.value as OrdenAlumnos)} aria-label="Ordenar alumnos por">
            {ORDENES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.nombre}
              </option>
            ))}
          </select>
        </label>
        {tildados === null && (
          <label className="check">
            <input type="checkbox" checked={verArchivados} onChange={(e) => setVerArchivados(e.target.checked)} />
            Mostrar archivados
          </label>
        )}
      </div>

      {visibles.length === 0 ? (
        <p className="tenue">{vacio}</p>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla clicable">
            <thead>
              <tr>
                {tildados !== null && <th className="columna-tilde" aria-label="En el turno"></th>}
                <th className={orden === 'nombre' ? 'ordenada' : undefined}>Nombre</th>
                {conAlta && <th className="ordenada">Agregado</th>}
                <th>Controles</th>
                <th className={orden === 'ultimoControl' ? 'ordenada' : undefined}>Último control</th>
                <th className={orden === 'proximoControl' ? 'ordenada' : undefined}>Próximo control</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((a) => (
                <tr
                  key={a.id}
                  className={tildados?.has(a.id) ? 'tildada' : undefined}
                  onClick={() => (tildados !== null ? alternarTildado(a.id) : navegar(`/alumnos/${a.id}`))}
                >
                  {tildados !== null && (
                    <td className="columna-tilde">
                      <input
                        type="checkbox"
                        checked={tildados.has(a.id)}
                        onChange={() => alternarTildado(a.id)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`${a.nombre} viene al turno ${turno?.nombre ?? ''}`}
                      />
                    </td>
                  )}
                  <td>
                    {a.nombre} {a.archivado && <span className="etiqueta gris">Archivado</span>}
                    {/* Mirando un turno, no hace falta repetirlo en cada fila. */}
                    {(filtroValido === 'todos' || tildados !== null) && <TurnosDelAlumno turnoIds={a.turnoIds} turnos={turnos} />}
                  </td>
                  {conAlta && <td>{fechaDeAlta(a.creadoEn)}</td>}
                  <td>{a.cantidadControles}</td>
                  <td>{formatearFecha(a.ultimoControl)}</td>
                  <td>
                    {a.archivado ? (
                      '—'
                    ) : (
                      <EstadoControl estado={estadoDeControl({ ultimoControl: a.ultimoControl, frecuenciaDias: a.frecuenciaDias, hoy })} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
