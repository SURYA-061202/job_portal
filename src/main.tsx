import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startSessionTracking } from './lib/session'

// Expired sessions are signed out before the first render.
startSessionTracking()
  .catch((error) => console.error('Session check failed:', error))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
