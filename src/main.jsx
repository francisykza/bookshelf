import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { instalarToqueGlobal } from './audio/toqueGlobal'
import { playUiSound } from './audio/uiSounds'
import { showDiagnostics } from './diag'
import { seedPilotLibrary } from './features/pisoLab/sampleLibrary'
import { RedDeSeguridad } from './ui/RedDeSeguridad'
import { recargarUnaVez } from './ui/recarga'
import { vigilarVersion } from './ui/versionNueva'
import { esProduccion } from './domain/direcciones'
import { instalarRegistroFallos } from './ui/registroFallos'

// 1.242.1 · Lo que falla sin romper la pantalla, apuntado para el aviso de tu piso y la ficha de ?diag
instalarRegistroFallos()

// Piloto: la biblioteca de prueba se prepara antes de que la app lea el almacenamiento
if (location.search.includes('piloto=')) {
  performance.setResourceTimingBufferSize?.(3000)
  try {
    seedPilotLibrary(location, localStorage)
  } catch (error) {
    console.warn('Piloto: sin almacenamiento para la biblioteca de prueba', error)
  }
}

// 1.159: si un trozo de código de otra versión ya no está (la app llevaba días abierta), Vite avisa antes de fallar: se recarga
// una vez y la página nueva trae los suyos. Si no, lo recoge la red de seguridad (src/ui/RedDeSeguridad.jsx)
window.addEventListener('vite:preloadError', (event) => {
  if (recargarUnaVez()) event.preventDefault()
})

// 1.180: todo lo que se toca suena (lo que no tiene sonido propio, con el toque de madera)
instalarToqueGlobal(() => playUiSound('toque'))

// 1.185 · El escaparate del Libotown Design System (docs/DESIGN_SYSTEM.md): /?piloto=ui enseña las piezas, solo fuera de producción
const escaparate = new URLSearchParams(location.search).get('piloto') === 'ui' && !esProduccion(location.hostname)
const Escaparate = escaparate ? lazy(() => import('./components/ui/escaparate/Escaparate.jsx')) : null

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RedDeSeguridad>
      {Escaparate ? (
        <Suspense fallback={null}>
          <Escaparate />
        </Suspense>
      ) : (
        <App />
      )}
    </RedDeSeguridad>
  </StrictMode>,
)

// PWA: el service worker solo en la versión compilada (en desarrollo guardaría módulos a medio editar)
// En el piloto no: las medidas contarían lo guardado por él, y una versión nueva tardaría en verse
if ('serviceWorker' in navigator && import.meta.env.PROD && !location.search.includes('piloto=')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Una versión nueva espera y se pone cuando la app pasa a segundo plano; desde la 1.162.2, al volver se recarga con
        // ella (antes, sin recargar: SPEC §11.6) y cada vuelta pregunta si hay otra (src/ui/versionNueva.js)
        vigilarVersion(navigator.serviceWorker, reg)
      })
      .catch(() => {})
  })
}

showDiagnostics()
