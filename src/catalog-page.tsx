/**
 * Standalone catalogue (catalog.html): the whole portfolio as a plain, fast, linkable page.
 * For recruiters short on time, for sharing a link, and for browsers without WebGL.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PROFILE } from './content'
import { LANG, T } from './i18n'
import { CatalogBody } from './ui/Catalog'
import { LangToggle } from './ui/LangToggle'
import { ThemeToggle } from './ui/ThemeToggle'
import './styles.css'

export function CatalogPage({ noWebGL = false }: { noWebGL?: boolean }) {
  document.title = T('圖書目錄｜' + PROFILE.name, PROFILE.name + ' · Catalogue')
  return (
    <main className="catalog-page">
      <header className="sheet cp-head">
        <span className="k">{PROFILE.role}</span>
        <h1>{T(PROFILE.name + '・圖書目錄', PROFILE.name + ' · Catalogue')}</h1>
        <p>{PROFILE.intro}</p>
        {noWebGL ? (
          <p className="todo">{T('這個瀏覽器不支援 3D，所以先顯示圖書目錄。', 'This browser can\'t show 3D, so here is the catalogue instead.')}</p>
        ) : (
          <a className="btn primary" href={'./?lang=' + LANG}>
            {T('走進書店街', 'Walk into the Bookstreet')}
          </a>
        )}
        <div className="cp-tools">
          <LangToggle className="unlit-btn" />
          <ThemeToggle />
        </div>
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
