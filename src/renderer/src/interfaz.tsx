// Piezas de interfaz compartidas por toda la app (según la skill apple-design):
// - Diálogo de confirmación propio: atenúa el fondo para enfocar, el botón peligroso va en rojo
//   y "Cancelar" es la opción por defecto (Esc o Enter nunca borran nada por accidente).
// - Avisos breves de confirmación ("Control guardado") que se van solos.
// - Protección de cambios sin guardar: si un formulario tiene cambios y se toca un link, pregunta.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

interface OpcionesConfirmar {
  titulo: string
  mensaje?: string
  /** Texto del botón que confirma (por ejemplo "Eliminar"). */
  confirmar: string
  /** Acción destructiva: el botón va en rojo. */
  peligro?: boolean
}

interface Interfaz {
  confirmar: (opciones: OpcionesConfirmar) => Promise<boolean>
  avisar: (texto: string) => void
  /** Lo usan los formularios: true mientras hay cambios sin guardar. */
  marcarCambios: (sucio: boolean) => void
  /** Sale de la pantalla actual preguntando antes si hay cambios sin guardar. */
  salir: (accion: () => void) => Promise<void>
}

const Contexto = createContext<Interfaz | null>(null)

export function useInterfaz(): Interfaz {
  const c = useContext(Contexto)
  if (!c) throw new Error('useInterfaz fuera de ProveedorInterfaz')
  return c
}

/** Para formularios: avisa si hay cambios sin guardar mientras el formulario está abierto. */
export function useCambiosSinGuardar(sucio: boolean): void {
  const { marcarCambios } = useInterfaz()
  useEffect(() => {
    marcarCambios(sucio)
  }, [sucio, marcarCambios])
  useEffect(() => () => marcarCambios(false), [marcarCambios])
}

type Pendiente = OpcionesConfirmar & { id: number; resolver: (ok: boolean) => void }
type Aviso = { id: number; texto: string; saliendo: boolean }

const SALIDA_MS = 160
const DURACION_AVISO_MS = 2600

export function ProveedorInterfaz({ children }: { children: ReactNode }) {
  const [dialogo, setDialogo] = useState<Pendiente | null>(null)
  const [cerrando, setCerrando] = useState(false)
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const sucio = useRef(false)
  const siguienteId = useRef(1)

  const cerrar = useCallback(
    (ok: boolean) => {
      if (!dialogo) return
      setCerrando(true)
      // La salida es corta y simétrica a la entrada; la respuesta se entrega enseguida.
      dialogo.resolver(ok)
      // Solo se quita ESTE diálogo: si mientras tanto se abrió otro (doble confirmación), queda.
      setTimeout(() => {
        setDialogo((actual) => (actual === dialogo ? null : actual))
        setCerrando(false)
      }, SALIDA_MS)
    },
    [dialogo]
  )

  const confirmarConEntrada = useCallback(
    (opciones: OpcionesConfirmar) =>
      new Promise<boolean>((resolver) => {
        setCerrando(false)
        setDialogo({ ...opciones, resolver, id: siguienteId.current++ })
      }),
    []
  )

  const avisar = useCallback((texto: string) => {
    const id = siguienteId.current++
    setAvisos((a) => [...a.slice(-2), { id, texto, saliendo: false }])
    setTimeout(() => setAvisos((a) => a.map((x) => (x.id === id ? { ...x, saliendo: true } : x))), DURACION_AVISO_MS)
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), DURACION_AVISO_MS + SALIDA_MS)
  }, [])

  const marcarCambios = useCallback((s: boolean) => {
    sucio.current = s
  }, [])

  const confirmar = confirmarConEntrada

  const preguntarSalir = useCallback(
    () =>
      confirmar({
        titulo: '¿Salir sin guardar?',
        mensaje: 'Tenés cambios que todavía no guardaste. Si salís, se pierden.',
        confirmar: 'Salir sin guardar',
        peligro: true
      }),
    [confirmar]
  )

  const salir = useCallback(
    async (accion: () => void) => {
      if (sucio.current && !(await preguntarSalir())) return
      sucio.current = false
      accion()
    },
    [preguntarSalir]
  )

  // Cualquier link de la app (menú, "← volver", filas) pregunta antes si hay cambios sin guardar.
  useEffect(() => {
    const alHacerClic = (e: MouseEvent) => {
      if (!sucio.current) return
      const link = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
      if (!link || link.getAttribute('href') === location.hash) return
      e.preventDefault()
      e.stopPropagation()
      const destino = link.getAttribute('href')!
      void salir(() => {
        location.hash = destino
      })
    }
    document.addEventListener('click', alHacerClic, true)
    return () => document.removeEventListener('click', alHacerClic, true)
  }, [salir])

  return (
    <Contexto.Provider value={{ confirmar, avisar, marcarCambios, salir }}>
      {children}
      {dialogo && <Dialogo key={dialogo.id} opciones={dialogo} cerrando={cerrando} alResponder={cerrar} />}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso-flotante${a.saliendo ? ' saliendo' : ''}`}>
            <span className="aviso-flotante-icono" aria-hidden>
              ✓
            </span>
            {a.texto}
          </div>
        ))}
      </div>
    </Contexto.Provider>
  )
}

function Dialogo({ opciones, cerrando, alResponder }: { opciones: Pendiente; cerrando: boolean; alResponder: (ok: boolean) => void }) {
  const cancelar = useRef<HTMLButtonElement>(null)
  const aceptar = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    cancelar.current?.focus() // lo seguro primero
    return () => anterior?.focus?.()
  }, [])

  const teclado = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      alResponder(false)
    }
    // El foco no sale del diálogo mientras está abierto.
    if (e.key === 'Tab') {
      e.preventDefault()
      const siguiente = document.activeElement === cancelar.current ? aceptar.current : cancelar.current
      siguiente?.focus()
    }
  }

  return (
    <div className={`velo${cerrando ? ' cerrando' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && alResponder(false)}>
      <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="dialogo-titulo" aria-describedby="dialogo-mensaje" onKeyDown={teclado}>
        <h2 id="dialogo-titulo">{opciones.titulo}</h2>
        {opciones.mensaje && (
          <p id="dialogo-mensaje" className="dialogo-mensaje">
            {opciones.mensaje}
          </p>
        )}
        <div className="dialogo-acciones">
          <button ref={cancelar} className="secundario" onClick={() => alResponder(false)}>
            Cancelar
          </button>
          <button ref={aceptar} className={opciones.peligro ? 'boton-peligro' : undefined} onClick={() => alResponder(true)}>
            {opciones.confirmar}
          </button>
        </div>
      </div>
    </div>
  )
}
