import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// GitHub Pages cannot rewrite deep links to index.html. On project pages we
// switch to hash routing (and the deployment workflow builds with a relative
// base), so every route works on a static host without server configuration.
// Every other host gets clean, real URLs through BrowserRouter.
const Router = window.location.hostname.endsWith('github.io') ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)
