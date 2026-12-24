import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/baloo-2/wght.css'
import '@fontsource-variable/nunito-sans/opsz.css'
import './styles/index.css'
import { JourneyProvider } from './app/JourneyProvider'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <JourneyProvider>
      <App />
    </JourneyProvider>
  </StrictMode>,
)
