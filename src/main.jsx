import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './i18n'

// Build anchor: exposes the release tag on <html> and changes the bundle hash on rebuilds
document.documentElement.dataset.build = 'pepmake-2026-08-11-v4'
const appRoot = document.getElementById('root')
createRoot(appRoot).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>,
)
