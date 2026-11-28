import type { EstiloReporte } from './estiloReporte'

// Modelo de dominio compartido entre main, preload y renderer.
// Los nombres siguen GLOSSARY.md.

export type Objetivo = 'bajar' | 'subir' | 'mantener'
export type Sexo = 'femenino' | 'masculino'

/** Campos que pueden incluirse en un Reporte. */
export const CAMPOS_REPORTE = [
  'peso',
  'imc',
  'grasaPct',
  'masaGrasa',
  'musculo',
  'grasaVisceral',
  'masaOsea',
  'proteinaPct',
  'metabolismoBasal',
  'pecho',
  'cintura',
  'cadera',
  'muslo',
  'brazoRelajado',
  'brazoContraido'
] as const
export type CampoReporte = (typeof CAMPOS_REPORTE)[number]

/**
 * Campos que el Reporte incluye por defecto: todos menos los que la Instructora marcó
 * como "solo vos" (Datos privados, en Configuración).
 */
export const camposPorDefecto = (privados: readonly CampoReporte[]): CampoReporte[] =>
  CAMPOS_REPORTE.filter((c) => !privados.includes(c))

export interface Alumno {
  id: string
  nombre: string
  telefono: string | null
  /** YYYY-MM-DD */
  fechaNacimiento: string | null
  sexo: Sexo | null
  notas: string | null
  /** Siempre en metros. */
  alturaM: number | null
  objetivo: Objetivo
  frecuenciaDias: number
  archivado: boolean
  /** Turnos a los que viene (puede ser más de uno). */
  turnoIds: string[]
  /** Última selección de campos usada en un Reporte de este Alumno (historial; el Reporte arranca con la selección guardada, Configuracion.seleccionReporte). */
  camposReporte: CampoReporte[] | null
  creadoEn: string
  actualizadoEn: string
}

/** Alumno con datos resumidos de sus Controles, para listas. */
export interface AlumnoConResumen extends Alumno {
  /** Fecha del último Control (YYYY-MM-DD), o null si no tiene. */
  ultimoControl: string | null
  cantidadControles: number
}

export type AlumnoNuevo = Omit<Alumno, 'id' | 'creadoEn' | 'actualizadoEn' | 'archivado' | 'camposReporte' | 'turnoIds'>

/** Horario en que la Instructora da clase ("7 am", "16 hs"). Lo escribe ella; un Alumno puede estar en varios. */
export interface Turno {
  id: string
  nombre: string
  creadoEn: string
  actualizadoEn: string
}

/**
 * Un Control. Todos los valores son opcionales salvo la fecha.
 * Medidas de extremidades: siempre se guardan por lado (izquierdo / derecho).
 * Midiendo un solo lado se completa solo ese; `ambosLados` recuerda cómo midió
 * la Instructora, para mostrar el formulario igual en el próximo Control.
 */
export interface Control {
  id: string
  alumnoId: string
  /** YYYY-MM-DD */
  fecha: string
  /** Altura vigente al momento del Control, en metros. */
  alturaM: number | null
  pesoKg: number | null
  grasaPct: number | null
  musculoKg: number | null
  grasaVisceral: number | null
  masaOseaKg: number | null
  proteinaPct: number | null
  metabolismoBasalKcal: number | null
  pechoCm: number | null
  cinturaCm: number | null
  caderaCm: number | null
  ambosLados: boolean
  musloIzqCm: number | null
  musloDerCm: number | null
  brazoRelajadoIzqCm: number | null
  brazoRelajadoDerCm: number | null
  brazoContraidoIzqCm: number | null
  brazoContraidoDerCm: number | null
  notaReporte: string | null
  creadoEn: string
  actualizadoEn: string
}

export type ControlNuevo = Omit<Control, 'id' | 'creadoEn' | 'actualizadoEn'>

/** Un Reporte generado (historial). Hay uno por cada par de Controles comparados. */
export interface ReporteGuardado {
  id: string
  alumnoId: string
  controlBaseId: string
  controlActualId: string
  /** Fechas de los dos Controles (YYYY-MM-DD). */
  fechaBase: string
  fechaActual: string
  /** Dónde quedó el PDF en la compu. */
  ruta: string
  campos: CampoReporte[]
  nota: string | null
  creadoEn: string
  actualizadoEn: string
}

/** Datos de la Instructora que encabezan el Reporte. */
export interface Configuracion {
  nombreInstructora: string | null
  /** Instagram, WhatsApp o lo que quiera mostrar. */
  contacto: string | null
  /** Logo como data URL (image/png o image/jpeg). */
  logo: string | null
  /** Carpeta de las copias de seguridad; null = carpeta por defecto. */
  carpetaBackup: string | null
  /** Fecha y hora (ISO) de la última copia hecha. */
  ultimoBackup: string | null
  /** Último error al hacer la copia, si lo hubo. */
  errorBackup: string | null
  /** Datos que la Instructora marcó como "solo vos": no se tildan solos en el Reporte. */
  datosPrivados: CampoReporte[]
  /** Selección de datos que la Instructora guardó como predeterminada ("Guardar selección" en el Reporte); null = no guardó ninguna. */
  seleccionReporte: CampoReporte[] | null
  /** Cómo se ve el Reporte: colores, encabezado, foto, tipografía y pie (ver estiloReporte.ts). */
  estiloReporte: EstiloReporte
}
