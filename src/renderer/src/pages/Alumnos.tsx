import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { coincideBusqueda } from '@shared/busqueda'
import { estadoDeControl } from '@shared/controlPendiente'
import { formatearFecha, hoyLocal } from '@shared/formato'
import { ORDENES, ordenarAlumnos, type OrdenAlumnos } from '@shared/orden'
import type { AlumnoConResumen } from '@shared/tipos'
import EstadoControl from '../components/EstadoControl'

// El orden elegido se recuerda entre una vez y otra.
const CLAVE_ORDEN = 'fitness-control:orden-alumnos'
const ordenGuardado = (): OrdenAlumnos => {
  const v = localStorage.getItem(CLAVE_ORDEN)
  return ORDENES.some((o) => o.valor === v) ? (v as OrdenAlumnos) : 'nombre'
}

/** Fecha local (dd/mm/aaaa) de un momento ISO, como la del alta del Alumno. */
const fechaDeAlta = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState<AlumnoConResumen[]>([])
  const [verArchivados, setVerArchivados] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [orden, setOrden] = useState<OrdenAlumnos>(ordenGuardado)
  const [error, setError] = useState<string | null>(null)
  const navegar = useNavigate()

  useEffect(() => {
    window.api.alumnos
      .listar({ incluirArchivados: verArchivados })
      .then(setAlumnos)
      .catch((e: Error) => setError(e.message))
  }, [verArchivados])

  const cambiarOrden = (nuevo: OrdenAlumnos) => {
    setOrden(nuevo)
    localStorage.setItem(CLAVE_ORDEN, nuevo)
  }

  const hoy = hoyLocal()
  const visibles = ordenarAlumnos(
    alumnos.filter((a) => coincideBusqueda(a.nombre, busqueda)),
    orden,
    hoy
  )
  const conAlta = orden === 'agregados'

  return (
    <section>
      <div className="encabezado">
        <h1>Alumnos</h1>
        <Link className="boton" to="/alumnos/nuevo">
          + Nuevo alumno
        </Link>
      </div>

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
        <label className="check">
          <input type="checkbox" checked={verArchivados} onChange={(e) => setVerArchivados(e.target.checked)} />
          Mostrar archivados
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {visibles.length === 0 ? (
        <p className="tenue">{alumnos.length === 0 ? 'Todavía no hay alumnos cargados.' : 'Ningún alumno coincide con la búsqueda.'}</p>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla clicable">
            <thead>
              <tr>
                <th className={orden === 'nombre' ? 'ordenada' : undefined}>Nombre</th>
                {conAlta && <th className="ordenada">Agregado</th>}
                <th>Controles</th>
                <th className={orden === 'ultimoControl' ? 'ordenada' : undefined}>Último control</th>
                <th className={orden === 'proximoControl' ? 'ordenada' : undefined}>Próximo control</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((a) => (
                <tr key={a.id} onClick={() => navegar(`/alumnos/${a.id}`)}>
                  <td>
                    {a.nombre} {a.archivado && <span className="etiqueta gris">Archivado</span>}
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
