// Publica el instalador en GitHub Releases (lo usa `npm run release`, después de `npm run build`).
//
// - Las releases van a jtapiaa22/FitnessControl_Release: un repo público que solo tiene los
//   instaladores (de ahí descargan quienes compran la app y de ahí se actualiza sola). El código
//   queda en jtapiaa22/FitnessControl, que puede ser privado.
// - electron-builder solo lee GH_TOKEN; acá se le pasa el token propio de las releases
//   (GH_TOKEN_FitnessControl_release; en Windows el nombre no distingue mayúsculas). Necesita
//   permiso "Contents: Read and write" sobre FitnessControl_Release.
// - Las notas de la release salen de src/renderer/src/novedades.ts (la entrada de esta versión).
// - Antes de subir, crea la release vX.Y.Z si no existe: electron-builder sube los archivos en
//   paralelo y, si la release no existe, cada subida intenta crearla y una falla con
//   "Published releases must have a valid tag" (pasó con la v0.1.0).
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const REPO = 'jtapiaa22/FitnessControl_Release'
const token = process.env.GH_TOKEN_FITNESSCONTROL_RELEASE
if (!token) {
  console.error('Falta el token: definí GH_TOKEN_FitnessControl_release y abrí una terminal nueva.')
  process.exit(1)
}
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const tag = `v${version}`

// Notas de la release: la entrada de esta versión en novedades.ts.
const novedades = readFileSync(new URL('../src/renderer/src/novedades.ts', import.meta.url), 'utf8')
const entrada = novedades.split(/\{\s*version:\s*'/).find((b) => b.startsWith(`${version}'`)) ?? ''
// Cada cambio es una línea '…', (las versiones anteriores no entran: el split corta en la siguiente).
const cambios = [...entrada.matchAll(/^\s*'(.*)',?\s*$/gm)].map((m) => `- ${m[1]}`)
if (cambios.length === 0) {
  console.error(`Falta la entrada ${version} en src/renderer/src/novedades.ts (es lo que ve la instructora en "Acerca de").`)
  process.exit(1)
}
const notas = `## Novedades

${cambios.join('\n')}

**Descarga:** \`FitnessControl-Setup-${version}.exe\` (abajo, en *Assets*). Si ya tenés la app instalada, se actualiza sola.`

const github = (ruta, opciones = {}) =>
  fetch(`https://api.github.com/repos/${REPO}${ruta}`, {
    ...opciones,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'fitnesscontrol-release',
      'X-GitHub-Api-Version': '2022-11-28',
      ...opciones.headers
    }
  })

const existente = await github(`/releases/tags/${tag}`)
if (existente.status === 404) {
  const creada = await github('/releases', {
    method: 'POST',
    body: JSON.stringify({ tag_name: tag, target_commitish: 'main', name: `FitnessControl ${version}`, body: notas })
  })
  if (!creada.ok) {
    console.error(`No se pudo crear la release ${tag}: ${creada.status} ${await creada.text()}`)
    process.exit(1)
  }
  console.log(`Release ${tag} creada.`)
} else if (existente.ok) {
  console.log(`La release ${tag} ya existe: se reemplazan sus archivos.`)
} else {
  console.error(`No se pudo consultar GitHub (${existente.status}). ¿El token tiene permiso sobre ${REPO}?`)
  process.exit(1)
}

console.log(`Publicando ${tag} en ${REPO}…`)
const resultado = spawnSync('npx', ['electron-builder', '--win', '--x64', '--publish', 'always'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, GH_TOKEN: token }
})
process.exit(resultado.status ?? 1)
