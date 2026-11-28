import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { ProveedorInterfaz } from './interfaz'
// Fuentes del Reporte (tipografías "Deportiva" y "Clásica"), incluidas en la app: no hace falta internet.
import '@fontsource/oswald/latin-500.css'
import '@fontsource/oswald/latin-600.css'
import '@fontsource/lora/latin-600.css'
import '@fontsource/lora/latin-700.css'
import './estilos.css'

// Soltar un archivo sobre la ventana haría que Chromium lo abra y reemplace la app:
// se ignora (los archivos se eligen siempre con los botones).
for (const evento of ['dragover', 'drop'] as const) {
  window.addEventListener(evento, (e) => e.preventDefault())
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ProveedorInterfaz>
        <App />
      </ProveedorInterfaz>
    </HashRouter>
  </StrictMode>
)
