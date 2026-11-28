// Qué cambió en cada versión, para mostrarle a la Instructora en Configuración → Acerca de.
// Al publicar una versión nueva (npm run release), agregá su entrada arriba de todo.
export const NOVEDADES: { version: string; cambios: string[] }[] = [
  {
    version: '0.1.4',
    cambios: [
      'Configuración → Acerca de muestra el ícono nuevo con la marca de TADevStudio.'
    ]
  },
  {
    version: '0.1.3',
    cambios: [
      'Ícono nuevo con la marca de TADevStudio.'
    ]
  },
  {
    version: '0.1.2',
    cambios: [
      'Reporte: "Marcar todos" en cada grupo y "Guardar selección" para que los próximos reportes arranquen con tus tildes.',
      'Elegís qué datos son "solo vos" en Configuración (por defecto, ninguno).',
      'Las opciones del reporte se desplazan aparte de la vista previa: la nota y "Guardar PDF" siempre a mano.',
      'Lista de alumnos: ordenala por nombre, últimos agregados, último o próximo control. La búsqueda ignora tildes.',
      'El sexo del alumno ahora es obligatorio.',
      'Diálogos y avisos propios de la app, y aviso si salís de un formulario sin guardar.'
    ]
  },
  {
    version: '0.1.1',
    cambios: [
      'Comparación: figura del cuerpo con cada medida y su cambio, en los dos controles comparados.',
      'Pasá el mouse por una parte del cuerpo para resaltarla, o tocala para ver su detalle y cómo fue cambiando.',
      'El reporte en PDF también muestra la figura con las medidas que elegiste.'
    ]
  },
  {
    version: '0.1.0',
    cambios: [
      'Alumnos, controles con balanza y medidas, y aviso de a quién le toca control.',
      'Comparación entre controles con gráficos y reportes en PDF con tu logo.',
      'Envío del reporte por WhatsApp y copias de seguridad automáticas.',
      'La app se actualiza sola: busca versiones nuevas, las descarga y se instalan al cerrarla.'
    ]
  }
]
