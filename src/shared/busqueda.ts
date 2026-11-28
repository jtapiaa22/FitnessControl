// Búsqueda de alumnos por nombre.

/** Minúsculas y sin tildes: "Pérez" y "perez" se escriben igual para buscar. */
const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').trim()

/** Si el nombre coincide con lo que se escribió en el buscador (sin importar tildes ni mayúsculas). */
export function coincideBusqueda(nombre: string, busqueda: string): boolean {
  return normalizar(nombre).includes(normalizar(busqueda))
}
