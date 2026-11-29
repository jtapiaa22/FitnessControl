import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { ETIQUETA_CAMPO, GRUPOS_CAMPOS } from '@shared/etiquetas'
import type { CampoReporte } from '@shared/tipos'
import AcercaDe from '../components/AcercaDe'
import CopiasDeSeguridad from '../components/CopiasDeSeguridad'
import EstiloDelReporte from '../components/EstiloDelReporte'
import { mensajeDeError } from '../errores'
import { logoConFondoClaro, logoSinFondo } from '../fondoDelLogo'
import { useCambiosSinGuardar, useInterfaz } from '../interfaz'

const TAMANO_MAXIMO_LOGO = 1_500_000

/** Secciones de Configuración, cada una en su pestaña: /configuracion/<seccion>. */
const SECCIONES = [
  { id: 'datos', nombre: 'Tus datos' },
  { id: 'estilo', nombre: 'Estilo del reporte' },
  { id: 'privados', nombre: 'Datos solo para vos' },
  { id: 'copias', nombre: 'Copias de seguridad' },
  { id: 'acerca', nombre: 'Acerca de' }
] as const

export default function Configuracion() {
  const { seccion = 'datos' } = useParams()
  const actual = SECCIONES.find((s) => s.id === seccion) ?? SECCIONES[0]

  return (
    <section>
      <h1>Configuración</h1>
      <nav className="pestanas" aria-label="Secciones de Configuración">
        {SECCIONES.map((s) => (
          <NavLink key={s.id} to={`/configuracion/${s.id}`} className={({ isActive }) => `pestana${isActive || (s.id === 'datos' && !seccion) ? ' activa' : ''}`}>
            {s.nombre}
          </NavLink>
        ))}
      </nav>
      <div className="pestana-contenido" key={actual.id}>
        {actual.id === 'datos' && <TusDatos />}
        {actual.id === 'estilo' && <EstiloDelReporte />}
        {actual.id === 'privados' && <DatosSoloParaVos />}
        {actual.id === 'copias' && (
          <div className="seccion-angosta">
            <CopiasDeSeguridad />
          </div>
        )}
        {actual.id === 'acerca' && (
          <div className="seccion-angosta">
            <AcercaDe />
          </div>
        )}
      </div>
    </section>
  )
}

/** Nombre, contacto y logo: lo que encabeza los reportes. */
function TusDatos() {
  const [nombre, setNombre] = useState('')
  const [contacto, setContacto] = useState('')
  const [logo, setLogo] = useState<string | null>(null)
  const [guardado, setGuardado] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Fondo blanco pegado al logo: se detecta solo y se ofrece quitarlo (con "Deshacer").
  const [fondoClaro, setFondoClaro] = useState(false)
  const [logoAnterior, setLogoAnterior] = useState<string | null>(null)
  const [quitando, setQuitando] = useState(false)
  const { avisar } = useInterfaz()

  useEffect(() => {
    let vigente = true
    if (!logo) setFondoClaro(false)
    else void logoConFondoClaro(logo).then((s) => vigente && setFondoClaro(s))
    return () => {
      vigente = false
    }
  }, [logo])

  async function quitarFondo() {
    if (!logo) return
    setQuitando(true)
    try {
      const nuevo = await logoSinFondo(logo)
      setLogoAnterior(logo)
      setLogo(nuevo)
    } catch {
      setError('No se pudo quitar el fondo de esta imagen.')
    } finally {
      setQuitando(false)
    }
  }

  const firma = JSON.stringify([nombre.trim(), contacto.trim(), logo])
  useCambiosSinGuardar(guardado !== null && firma !== guardado)

  useEffect(() => {
    void window.api.configuracion.obtener().then((c) => {
      setNombre(c.nombreInstructora ?? '')
      setContacto(c.contacto ?? '')
      setLogo(c.logo)
      setGuardado(JSON.stringify([c.nombreInstructora ?? '', c.contacto ?? '', c.logo]))
    })
  }, [])

  function elegirLogo(e: ChangeEvent<HTMLInputElement>) {
    setError(null)
    const archivo = e.target.files?.[0]
    if (!archivo) return
    if (!['image/png', 'image/jpeg'].includes(archivo.type)) return setError('El logo tiene que ser PNG o JPG.')
    if (archivo.size > TAMANO_MAXIMO_LOGO) return setError('El logo es muy pesado (máximo 1,5 MB).')
    const lector = new FileReader()
    lector.onload = () => {
      setLogoAnterior(null)
      setLogo(String(lector.result))
    }
    lector.readAsDataURL(archivo)
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    try {
      await window.api.configuracion.guardar({ nombreInstructora: nombre.trim() || null, contacto: contacto.trim() || null, logo })
      setGuardado(firma)
      setError(null)
      setLogoAnterior(null)
      avisar('Configuración guardada')
    } catch (err) {
      setError(mensajeDeError(err))
    }
  }

  return (
    <form onSubmit={guardar} className="formulario seccion-angosta">
      <p className="tenue" style={{ marginTop: 0 }}>
        Tus datos y tu logo aparecen en el encabezado de los reportes.
      </p>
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
          {logo ? (
            // Sobre fondo claro y oscuro: así se nota enseguida si el logo trae un fondo pegado.
            <div className="logo-fondos" title="Así se ve tu logo sobre fondo claro y oscuro">
              <span className="logo-fondo claro">
                <img src={logo} alt="Logo" className="logo-vista" />
              </span>
              <span className="logo-fondo oscuro">
                <img src={logo} alt="" className="logo-vista" />
              </span>
            </div>
          ) : (
            <span className="tenue">Sin logo</span>
          )}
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
        {logo && fondoClaro && (
          <div className="aviso-logo">
            <span>Tu logo tiene un fondo blanco: en un encabezado oscuro o de color se va a ver un cuadrado blanco.</span>
            <button type="button" className="chico" onClick={quitarFondo} disabled={quitando}>
              {quitando ? 'Quitando…' : 'Quitar fondo blanco'}
            </button>
          </div>
        )}
        {logo && logoAnterior && !fondoClaro && (
          <div className="aviso-logo listo">
            <span>Listo, el fondo quedó transparente. Tocá Guardar para usarlo.</span>
            <button
              type="button"
              className="enlace"
              onClick={() => {
                setLogo(logoAnterior)
                setLogoAnterior(null)
              }}
            >
              Deshacer
            </button>
          </div>
        )}
      </fieldset>
      {error && <p className="error">{error}</p>}
      <div className="acciones">
        <button type="submit">Guardar</button>
      </div>
    </form>
  )
}

/** Los datos que la Instructora prefiere no mostrarle al Alumno. */
function DatosSoloParaVos() {
  const [privados, setPrivados] = useState<CampoReporte[]>([])
  const [guardados, setGuardados] = useState<CampoReporte[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { avisar } = useInterfaz()

  const ordenados = (l: readonly CampoReporte[]) => JSON.stringify([...l].sort())
  useCambiosSinGuardar(guardados !== null && ordenados(privados) !== ordenados(guardados))

  useEffect(() => {
    void window.api.configuracion.obtener().then((c) => {
      setPrivados(c.datosPrivados)
      setGuardados(c.datosPrivados)
    })
  }, [])

  async function guardar(e: FormEvent) {
    e.preventDefault()
    try {
      // Lo que recién marca como "solo vos" deja de venir tildado en el próximo Reporte.
      const antes = await window.api.configuracion.obtener()
      const nuevos = privados.filter((c) => !antes.datosPrivados.includes(c))
      const seleccion = antes.seleccionReporte?.filter((c) => !nuevos.includes(c)) ?? null
      await window.api.configuracion.guardar({ datosPrivados: privados, seleccionReporte: seleccion })
      setGuardados(privados)
      setError(null)
      avisar('Configuración guardada')
    } catch (err) {
      setError(mensajeDeError(err))
    }
  }

  return (
    <form onSubmit={guardar} className="formulario seccion-angosta">
      <fieldset>
        <legend>Datos solo para vos</legend>
        <p className="tenue">
          Marcá los datos que preferís no mostrarle al alumno. Se ven con la etiqueta «solo vos» y no vienen tildados en el reporte (igual
          podés agregarlos a mano).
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
  )
}
