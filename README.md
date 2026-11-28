# FitnessControl

App de escritorio (Windows) para que una instructora de entrenamiento personalizado registre las mediciones de sus alumnos (balanza y cinta), compare su progreso entre controles y les entregue un reporte en PDF.

Stack: Electron + TypeScript + React + Vite, SQLite local (`better-sqlite3`), Recharts y Vitest. Los requisitos están en [docs/requisitos-iniciales.md](docs/requisitos-iniciales.md) y el vocabulario del dominio en [GLOSSARY.md](GLOSSARY.md).

## Desarrollo

```powershell
npm install
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la app en modo desarrollo |
| `npm test` | Corre los tests (cálculos, comparación, controles pendientes) |
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm run demo` | Carga 5 alumnos de ejemplo, marcados "(alumno de ejemplo)" en sus notas, los turnos 7 am, 8:30 y 18 hs si no existen, y tus datos y el estilo del reporte con la marca de TADevStudio (logo en `scripts/demo/`). Con la app cerrada |
| `npm run demo -- --borrar` | Borra solo los alumnos de ejemplo |
| `npm run instalador` | Genera el instalador de Windows (sin publicarlo) |
| `npm run release` | Genera el instalador y lo **publica** en GitHub: las apps instaladas se actualizan solas |

## Publicar una versión nueva (actualización automática)

Mismo esquema que KioscoApp: la app instalada se actualiza sola desde **GitHub Releases**, pero las releases van a un repo aparte:

- **Código:** `jtapiaa22/FitnessControl` (este repo; puede ser privado).
- **Instaladores:** [`jtapiaa22/FitnessControl_Release`](https://github.com/jtapiaa22/FitnessControl_Release), público. De ahí descarga quien compra la app y de ahí se actualiza sola.

1. Subí la versión en `package.json` (por ejemplo, de 0.1.0 a 0.1.1):

   ```powershell
   npm version patch --no-git-tag-version
   ```

2. Agregá las novedades de la versión arriba de todo en `src/renderer/src/novedades.ts`. Se muestran en Configuración → Acerca de y son también las notas de la release en GitHub (sin esa entrada, `npm run release` no publica).

3. Publicala. Usa la variable de entorno `GH_TOKEN_FitnessControl_release`, con permiso **Contents: Read and write** sobre `FitnessControl_Release` (si la acabás de crear, abrí una terminal nueva):

   ```powershell
   npm run release
   ```

   Esto crea la release (por ejemplo `v0.1.2`) en `FitnessControl_Release` con el instalador, su `.blockmap` y `latest.yml`.

4. Hacé commit y push del cambio de versión.

**Qué pasa en la compu de la instructora:**
- La app busca versiones nuevas a los 15 segundos de abrirse y después cada 4 horas. La descarga sola, en segundo plano.
- Cuando termina de descargar, aparece arriba un aviso: *"Hay una versión nueva. Se instala sola la próxima vez que cierres la app"*, con el botón **Reiniciar y actualizar**.
- **Nunca se reinicia sola** en medio del trabajo. Antes de instalar se hace igual la copia de seguridad.
- También puede buscar a mano en **Configuración → Acerca de → Buscar actualizaciones**.

**Importante:**
- Desde la 0.1.2 las actualizaciones salen de `FitnessControl_Release`. Una instalación de la 0.1.0 o 0.1.1 todavía las busca en el repo del código: hay que instalarle una vez a mano el instalador 0.1.2 (los datos no se pierden).
- En `npm run dev` las actualizaciones están desactivadas.
- `FitnessControl_Release` es **público**, así que la app no necesita ningún token para bajar actualizaciones. Si algún día lo pasás a privado, hay que compilar con un token de solo lectura: `FITNESS_UPDATE_TOKEN=... npm run release`, igual que `KIOSCO_UPDATE_TOKEN` en KioscoApp. Ver `src/main/actualizaciones.ts`.

## Generar el instalador (sin publicar)

```powershell
npm run instalador
```

El instalador queda en `release\<versión>\FitnessControl-Setup-<versión>.exe`, por ejemplo `release\0.1.0\FitnessControl-Setup-0.1.0.exe`. Es el único archivo que hay que pasarle a la instructora.

- Para una versión nueva, subí el número de `"version"` en `package.json` antes de generar el instalador. Para que les llegue sola a quienes ya la tienen instalada, usá `npm run release` (ver arriba).
- Instalar una versión nueva encima de la anterior **no borra los datos**, y desinstalar tampoco.
- El instalador no está firmado digitalmente. La primera vez, Windows puede mostrar "Windows protegió su PC": se instala con **Más información → Ejecutar de todas formas**. Ver "Firma digital" más abajo.
- El ícono sale de `build/icon.ico` (y `build/icon.png`). Para cambiarlo, reemplazá esos archivos.

## Autoría

FitnessControl es un producto de **TADevStudio**. Figura como empresa y copyright en las propiedades del `.exe` y del instalador (`package.json` → `author`, `electron-builder.yml` → `copyright`), y en la app (barra lateral y Configuración → Acerca de).

## Firma digital (pendiente)

Sin firma, Windows muestra "Editor desconocido". Para que muestre "TADevStudio" hace falta un certificado de firma de código a nombre de TADevStudio:

- **Certificado OV** de una autoridad certificante (SSL.com, Sectigo, DigiCert, etc.): unos US$ 150 a 450 por año. Exige validar la identidad de la empresa o persona, y desde 2023 la clave va en un token físico o en la nube del proveedor. Desde 2026 dura como máximo unos 15 meses.
- **Azure Artifact Signing** (ex Trusted Signing, US$ 9,99 por mes): por ahora solo para personas de EE. UU. o Canadá y empresas de EE. UU., Canadá, UE y Reino Unido.

Con el certificado, `electron-builder` firma solo: se configura en `electron-builder.yml` (sección `win.signtoolOptions`, o `win.azureSignOptions` para Azure) y se vuelve a correr `npm run instalador`. Aun firmado, SmartScreen puede avisar al principio hasta que el certificado gana reputación con las descargas.

## Dónde están los datos

Los datos de desarrollo y los de la app instalada **nunca se mezclan**:

| | App instalada | `npm run dev` |
|---|---|---|
| Base de datos | `%APPDATA%\fitness-control\fitness-control.db` | `.datos-dev\fitness-control.db` (dentro del proyecto, ignorado por git) |
| Copias de seguridad (por defecto) | `Documentos\FitnessControl\Copias` | `.datos-dev\copias` |
| Reportes (carpeta sugerida) | `Documentos\FitnessControl\Reportes\<Alumno>` | `.datos-dev\reportes\<Alumno>` |

`npm run demo` carga los alumnos de ejemplo en `.datos-dev`, nunca en la carpeta de la app instalada.

- Al cerrar la app se guarda una copia del día en la carpeta elegida en **Configuración → Copias de seguridad**. Se conservan las últimas 30.
- Restaurar una copia reemplaza todos los datos. Antes de hacerlo, la app guarda los datos actuales en su carpeta de datos como `antes-de-restaurar-<fecha>.db`.

## Variables solo para pruebas automáticas

| Variable | Efecto |
|---|---|
| `FITNESS_DATOS` | Usa otra carpeta de datos (para no tocar los datos reales) |
| `FITNESS_PDF_DESTINO` | Guarda el PDF en esa carpeta sin mostrar el diálogo |
| `FITNESS_COPIA_A_RESTAURAR` | Usa ese archivo como copia a restaurar sin mostrar el diálogo |
| `FITNESS_SIN_ABRIR` | "Enviar por WhatsApp" no abre WhatsApp (solo escribe el enlace en la consola) |
