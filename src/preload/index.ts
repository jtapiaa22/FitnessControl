import { contextBridge, ipcRenderer } from 'electron'
import { CANALES, type EstadoActualizacion, type FitnessApi } from '@shared/api'

const api: FitnessApi = {
  alumnos: {
    listar: (opciones) => ipcRenderer.invoke(CANALES.alumnosListar, opciones),
    obtener: (id) => ipcRenderer.invoke(CANALES.alumnosObtener, id),
    crear: (datos) => ipcRenderer.invoke(CANALES.alumnosCrear, datos),
    actualizar: (id, cambios) => ipcRenderer.invoke(CANALES.alumnosActualizar, id, cambios),
    eliminar: (id) => ipcRenderer.invoke(CANALES.alumnosEliminar, id)
  },
  turnos: {
    listar: () => ipcRenderer.invoke(CANALES.turnosListar),
    crear: (nombre) => ipcRenderer.invoke(CANALES.turnosCrear, nombre),
    renombrar: (id, nombre) => ipcRenderer.invoke(CANALES.turnosRenombrar, id, nombre),
    eliminar: (id) => ipcRenderer.invoke(CANALES.turnosEliminar, id),
    definirAlumnos: (turnoId, alumnoIds) => ipcRenderer.invoke(CANALES.turnosDefinirAlumnos, turnoId, alumnoIds),
    definirDelAlumno: (alumnoId, turnoIds) => ipcRenderer.invoke(CANALES.turnosDefinirDelAlumno, alumnoId, turnoIds)
  },
  controles: {
    listarPorAlumno: (alumnoId) => ipcRenderer.invoke(CANALES.controlesListar, alumnoId),
    crear: (datos) => ipcRenderer.invoke(CANALES.controlesCrear, datos),
    actualizar: (id, cambios) => ipcRenderer.invoke(CANALES.controlesActualizar, id, cambios),
    eliminar: (id) => ipcRenderer.invoke(CANALES.controlesEliminar, id)
  },
  configuracion: {
    obtener: () => ipcRenderer.invoke(CANALES.configuracionObtener),
    guardar: (cambios) => ipcRenderer.invoke(CANALES.configuracionGuardar, cambios)
  },
  backup: {
    carpeta: () => ipcRenderer.invoke(CANALES.backupCarpeta),
    elegirCarpeta: () => ipcRenderer.invoke(CANALES.backupElegirCarpeta),
    hacerCopia: () => ipcRenderer.invoke(CANALES.backupHacerCopia),
    abrirCarpeta: () => ipcRenderer.invoke(CANALES.backupAbrirCarpeta),
    elegirCopia: () => ipcRenderer.invoke(CANALES.backupElegirCopia),
    restaurar: (ruta) => ipcRenderer.invoke(CANALES.backupRestaurar, ruta)
  },
  actualizaciones: {
    estado: () => ipcRenderer.invoke(CANALES.actualizacionEstadoActual),
    buscar: () => ipcRenderer.invoke(CANALES.actualizacionBuscar),
    instalarAhora: () => ipcRenderer.invoke(CANALES.actualizacionInstalar),
    alCambiar: (fn) => {
      const escuchar = (_e: Electron.IpcRendererEvent, estado: EstadoActualizacion) => fn(estado)
      ipcRenderer.on(CANALES.actualizacionEstado, escuchar)
      return () => ipcRenderer.removeListener(CANALES.actualizacionEstado, escuchar)
    }
  },
  reporte: {
    guardarPdf: (datos) => ipcRenderer.invoke(CANALES.reporteGuardarPdf, datos),
    historial: (alumnoId) => ipcRenderer.invoke(CANALES.reporteHistorial, alumnoId),
    abrir: (id) => ipcRenderer.invoke(CANALES.reporteAbrir, id),
    mostrarEnCarpeta: (id) => ipcRenderer.invoke(CANALES.reporteMostrar, id),
    enviarPorWhatsApp: (id) => ipcRenderer.invoke(CANALES.reporteWhatsApp, id),
    quitar: (id) => ipcRenderer.invoke(CANALES.reporteQuitar, id)
  }
}

contextBridge.exposeInMainWorld('api', api)
