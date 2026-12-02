import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './i18n'
import { stripLocale } from './config/locales'

// Build anchor: exposes the release tag on <html> and changes the bundle hash on rebuilds
document.documentElement.dataset.build = 'pepmake-2026-08-11-v4'
const appRoot = document.getElementById('root')
const path = stripLocale(location.pathname)
let initialPage
let initialProducts

try {
  if (/^\/blog\/[^/]+\/?$/.test(path)) {
    initialPage = { name: 'blog', Component: (await import('./pages/Blog.jsx')).default }
  } else if (/^\/faq\/?$/.test(path)) {
    initialPage = { name: 'faq', Component: (await import('./pages/Faq.jsx')).default }
  } else if (/^\/products(?:\/[^/]+)?\/?$/.test(path) && appRoot.firstElementChild) {
    const [module, data] = await Promise.all([
      import('./pages/Products.jsx'),
      fetch('/api/products', { signal: AbortSignal.timeout(6000) }).then(response => response.json()).catch(() => null),
    ])
    initialPage = { name: 'products', Component: module.default }
    if (data?.success && Array.isArray(data.products)) initialProducts = data.products
  }
} catch {
  // The normal lazy route can retry loading when the initial request fails.
}

// The snapshot remains visible while the first route's module is downloaded.
// React will create its own head elements when it replaces the snapshot.
document.head.querySelectorAll('[data-pepmake-snapshot],[data-pepmake-fallback]').forEach(node => node.remove())

createRoot(appRoot).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <LanguageProvider>
          <App initialPage={initialPage} initialProducts={initialProducts} />
        </LanguageProvider>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>,
)
