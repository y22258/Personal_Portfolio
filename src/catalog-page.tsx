/**
 * Standalone catalogue (catalog.html): the whole portfolio as a plain, fast, linkable page.
 * For recruiters short on time, for sharing a link, and for browsers without WebGL.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PROFILE } from './content'
import { CatalogBody } from './ui/Catalog'
import './styles.css'

export function CatalogPage({ noWebGL = false }: { noWebGL?: boolean }) {
  return (
    <main className="catalog-page">
      <header className="sheet cp-head">
        <span className="k">{PROFILE.role}</span>
        <h1>{PROFILE.name}・圖書目錄</h1>
        <p>{PROFILE.intro}</p>
        {noWebGL ? (
          <p className="todo">這個瀏覽器不支援 3D，所以先顯示圖書目錄。</p>
        ) : (
          <a className="btn primary" href="./">
            ▶ 走進書店街
          </a>
        )}
      </header>
      <div className="sheet">
        <CatalogBody />
      </div>
    </main>
  )
}

const root = document.getElementById('root')
if (root && document.body.classList.contains('page')) {
  createRoot(root).render(
    <StrictMode>
      <CatalogPage />
    </StrictMode>,
  )
}
