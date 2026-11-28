# FitnessControl

Desktop app (Electron + TypeScript) for a personal-training instructor: record each student's measurements (scale + tape), compare them over time, and produce a formal report for the student. Requirements: `docs/requisitos-iniciales.md`. User-facing text is in Spanish (Argentina).

## Comandos

- `npm run dev`: app en modo desarrollo
- `npm run typecheck` / `npm test` / `npm run build`
- `npm run instalador`: instalador de Windows en `release/<versión>/` (config en `electron-builder.yml`, ícono en `build/`)
- `npm run release`: publica en GitHub Releases de `jtapiaa22/FitnessControl_Release` (repo público solo con instaladores; usa `GH_TOKEN_FitnessControl_release`; las notas salen de `src/renderer/src/novedades.ts`; ver scripts/publicar.mjs); la app instalada se actualiza sola con electron-updater (`src/main/actualizaciones.ts`). Subir antes la versión con `npm version patch --no-git-tag-version`.
- `npm run demo` / `npm run demo -- --borrar`: alumnos de ejemplo marcados `(alumno de ejemplo)` en las notas, con turnos de ejemplo y la marca de TADevStudio en Configuración (logo en `scripts/demo/`; con la app cerrada; corre con Node directo, por eso enseña el alias `@shared` con `registerHooks`)
- Pruebas automáticas sin tocar datos reales: `FITNESS_DATOS`, `FITNESS_PDF_DESTINO`, `FITNESS_COPIA_A_RESTAURAR`, `FITNESS_SIN_ABRIR` (ver README)
- Carpetas en `src/main/carpetas.ts`: la app instalada usa `%APPDATA%\fitness-control` (y Documentos\FitnessControl para copias y reportes); `npm run dev` usa `.datos-dev\` dentro del proyecto. Nunca se mezclan. Solo el proceso main abre la base.
- Copias de seguridad: `src/main/backup.ts` (copia al cerrar, últimas 30, restaurar guardando antes la base actual).
- `better-sqlite3` necesita sus install scripts aprobados (`allowScripts` en package.json). Electron baja su binario con `node node_modules/electron/install.js` si falta `node_modules/electron/dist`.

## Estructura

- `src/shared/`: tipos de dominio, API del preload y cálculos puros (testeables con Vitest, sin DB).
- `src/main/`: proceso principal, backup, PDF, SQLite (`db/esquema.ts` con migraciones por `user_version`) e IPC.
- `src/preload/`: expone `window.api` (contextIsolation activado).
- `src/renderer/`: React + react-router (HashRouter). Confirmaciones, avisos breves y "¿Salir sin guardar?" van por `src/renderer/src/interfaz.tsx` (`useInterfaz`, `useCambiosSinGuardar`): no usar `window.confirm`.
- Diseño y movimiento según las skills `apple-design` y `animation-performance`: animar solo `transform`/`opacity`, nunca `transition: all`, y respetar `prefers-reduced-motion`.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
