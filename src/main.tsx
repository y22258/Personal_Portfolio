import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { CatalogPage } from './catalog-page'
import './styles.css'

const hasWebGL = (() => {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
})()

// Without WebGL the 3D street can't run: show the catalogue instead of a blank page.
createRoot(document.getElementById('root')!).render(<StrictMode>{hasWebGL ? <App /> : <CatalogPage noWebGL />}</StrictMode>)
