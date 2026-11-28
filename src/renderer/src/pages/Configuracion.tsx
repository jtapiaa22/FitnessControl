import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { ETIQUETA_CAMPO, GRUPOS_CAMPOS } from '@shared/etiquetas'
import type { CampoReporte } from '@shared/tipos'
import AcercaDe from '../components/AcercaDe'
import CopiasDeSeguridad from '../components/CopiasDeSeguridad'
import { useInterfaz } from '../interfaz'

const TAMANO_MAXIMO_LOGO = 1_500_000

/** Datos de la Instructora que van en el encabezado del Reporte. */
export default function Configuracion() {
  const [nombre, setNombre] = useState('')
  const [contacto, setContacto] = useState('')
  const [logo, setLogo] = useState<string | null>(null)
  const [privados, setPrivados] = useState<CampoReporte[]>([])
  const { avisar } = useInterfaz()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.api.configuracion.obtener().then((c) => {
      setNombre(c.nombreInstructora ?? '')
      setContacto(c.contacto ?? '')
      setLogo(c.logo)
      setPrivados(c.datosPrivados)
    })
  }, [])

  function elegirLogo(e: ChangeEvent<HTMLInputElement>) {
    setError(null)
    const archivo = e.target.files?.[0]
    if (!archivo) return
    if (!['image/png', 'image/jpeg'].includes(archivo.type)) return setError('El logo tiene que ser PNG o JPG.')
    if (archivo.size > TAMANO_MAXIMO_LOGO) return setError('El logo es muy pesado (máximo 1,5 MB).')
    const lector = new FileReader()
    lector.onload = () => setLogo(String(lector.result))
    lector.readAsDataURL(archivo)
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    // Lo que recién marca como "solo vos" deja de venir tildado en el próximo Reporte.
    const antes = await window.api.configuracion.obtener()
    const nuevos = privados.filter((c) => !antes.datosPrivados.includes(c))
    const ultimos = antes.seleccionReporte?.filter((c) => !nuevos.includes(c)) ?? null
    await window.api.configuracion.guardar({
      nombreInstructora: nombre.trim() || null,
      contacto: contacto.trim() || null,
      logo,
      datosPrivados: privados,
      seleccionReporte: ultimos
    })
    avisar('Configuración guardada')
  }

  return (
    <section>
      <h1>Configuración</h1>
      <p className="tenue">Tus datos y tu logo aparecen en el encabezado de los reportes.</p>
      <form onSubmit={guardar} className="formulario" style={{ maxWidth: 880 }}>
        <fieldset>
          <legend>Tus datos</legend>
          <div className="grilla">
            <label className="campo ancho">
              <span className="campo-etiqueta">Nombre (como querés que aparezca)</span>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Prof. Laura Gómez · Entrenamiento personalizado" />
            </label>
            <label className="campo ancho">
              <span className="campo-etiqueta">Contacto (opcional)</span>
              <input value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Ej.: @laura.entrena · 381 555-0000" />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Logo</legend>
          <div className="logo-config">
            {logo ? <img src={logo} alt="Logo" className="logo-vista" /> : <span className="tenue">Sin logo</span>}
            <div className="acciones">
              <label className="boton secundario">
                Elegir imagen…
                <input type="file" accept="image/png,image/jpeg" onChange={elegirLogo} hidden />
              </label>
              {logo && (
                <button type="button" className="secundario" onClick={() => setLogo(null)}>
                  Quitar
                </button>
              )}
            </div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Datos solo para vos</legend>
          <p className="tenue">
            Marcá los datos que preferís no mostrarle al alumno. Se ven con la etiqueta «solo vos» y no vienen tildados en el reporte
            (igual podés agregarlos a mano).
          </p>
          {GRUPOS_CAMPOS.map((g) => (
            <div key={g.titulo} className="grupo-privados">
              <span className="campo-etiqueta">{g.titulo}</span>
              <div className="fila">
                {g.campos.map((c) => (
                  <label key={c} className="check">
                    <input
                      type="checkbox"
                      checked={privados.includes(c)}
                      onChange={() => setPrivados((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))}
                    />
                    {ETIQUETA_CAMPO[c].nombre}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
        {error && <p className="error">{error}</p>}
        <div className="acciones">
          <button type="submit">Guardar</button>
        </div>
      </form>
      <div style={{ maxWidth: 880, marginTop: '1.5rem' }}>
        <CopiasDeSeguridad />
      </div>
      <div style={{ maxWidth: 880, marginTop: '1.5rem' }}>
        <AcercaDe />
      </div>
    </section>
  )
}
