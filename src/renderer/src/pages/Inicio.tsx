import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DIAS_DE_AVISO, diasParaProximoControl, estadoDeControl, type EstadoDeControl } from '@shared/controlPendiente'
import { formatearFecha, hoyLocal } from '@shared/formato'
import type { AlumnoConResumen, Turno } from '@shared/tipos'
import EstadoControl from '../components/EstadoControl'
import TurnosDelAlumno from '../components/TurnosDelAlumno'

type Fila = { alumno: AlumnoConResumen; estado: EstadoDeControl; faltan: number | null }

/**
 * Pendientes en dos cuadros: a quién le toca control (hoy o atrasado) y quiénes
 * tienen control en los próximos DIAS_DE_AVISO días, para ir organizándose.
 */
export default function Inicio() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [turnos, setTurnos] = useState<Turno[]>([])
  const [error, setError] = useState<string | null>(null)
  const navegar = useNavigate()

  useEffect(() => {
    const hoy = hoyLocal()
    Promise.all([window.api.alumnos.listar(), window.api.turnos.listar()])
      .then(([alumnos, t]) => {
        setTurnos(t)
        setFilas(
          alumnos.map((alumno) => {
            const estado = estadoDeControl({ ultimoControl: alumno.ultimoControl, frecuenciaDias: alumno.frecuenciaDias, hoy })
            return { alumno, estado, faltan: diasParaProximoControl(estado, hoy) }
          })
        )
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  const pendientes = (filas ?? [])
    .filter((f) => f.estado.pendiente)
    // Los más atrasados primero; los que nunca tuvieron Control, al final.
    .sort((a, b) => (b.estado.proximaFecha ? b.estado.diasDeAtraso : -1) - (a.estado.proximaFecha ? a.estado.diasDeAtraso : -1))
  const proximos = (filas ?? []).filter((f) => f.faltan !== null).sort((a, b) => a.faltan! - b.faltan!)

  const abrir = (id: string) => () => navegar(`/alumnos/${id}`)
  const cargar = (id: string) => (
    <Link className="boton chico" to={`/alumnos/${id}/controles/nuevo`} onClick={(e) => e.stopPropagation()}>
      Cargar control
    </Link>
  )

  return (
    <section>
      <h1>Pendientes</h1>
      {error && <p className="error">{error}</p>}
      {filas === null ? (
        <p className="tenue">Cargando…</p>
      ) : filas.length === 0 ? (
        <p className="tenue">
          Todavía no hay alumnos. <Link to="/alumnos/nuevo">Agregar el primero</Link>
        </p>
      ) : (
        <div className="cuadros-pendientes">
          <div className="cuadro-pendientes">
            <h2>
              Les toca control <span className="contador">{pendientes.length}</span>
            </h2>
            {pendientes.length === 0 ? (
              <p className="tenue vacio">Nadie tiene controles pendientes.</p>
            ) : (
              <div className="tabla-scroll">
                <table className="tabla clicable">
                  <thead>
                    <tr>
                      <th>Alumno</th>
                      <th>Último control</th>
                      <th>Estado</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendientes.map(({ alumno, estado }) => (
                      <tr key={alumno.id} onClick={abrir(alumno.id)}>
                        <td>
                          {alumno.nombre}
                          <TurnosDelAlumno turnoIds={alumno.turnoIds} turnos={turnos} />
                        </td>
                        <td>{formatearFecha(alumno.ultimoControl)}</td>
                        <td>
                          <EstadoControl estado={estado} />
                        </td>
                        <td className="derecha">{cargar(alumno.id)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="cuadro-pendientes">
            <h2>
              Próximos {DIAS_DE_AVISO} días <span className="contador">{proximos.length}</span>
            </h2>
            {proximos.length === 0 ? (
              <p className="tenue vacio">Nadie tiene control en los próximos {DIAS_DE_AVISO} días.</p>
            ) : (
              <div className="tabla-scroll">
                <table className="tabla clicable">
                  <thead>
                    <tr>
                      <th>Alumno</th>
                      <th>Próximo control</th>
                      <th>Falta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proximos.map(({ alumno, estado, faltan }) => (
                      <tr key={alumno.id} onClick={abrir(alumno.id)}>
                        <td>
                          {alumno.nombre}
                          <TurnosDelAlumno turnoIds={alumno.turnoIds} turnos={turnos} />
                        </td>
                        <td>{formatearFecha(estado.proximaFecha)}</td>
                        <td>
                          <span className="etiqueta gris">{faltan === 1 ? 'Mañana' : `En ${faltan} días`}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
