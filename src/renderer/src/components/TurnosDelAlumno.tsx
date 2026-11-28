import type { Turno } from '@shared/tipos'

/** Los Turnos de un Alumno como etiquetas, en orden del día. Nada si no tiene. */
export default function TurnosDelAlumno({ turnoIds, turnos }: { turnoIds: readonly string[]; turnos: readonly Turno[] }) {
  const suyos = turnos.filter((t) => turnoIds.includes(t.id))
  if (suyos.length === 0) return null
  return (
    <span className="turnos-alumno">
      {suyos.map((t) => (
        <span key={t.id} className="etiqueta turno">
          {t.nombre}
        </span>
      ))}
    </span>
  )
}
