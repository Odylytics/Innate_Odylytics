import { useEffect, useState } from 'react'
import { LangContext, type Lang } from './i18n'
import DemoChoice from './DemoChoice'
import type { StoryCase } from './story'
import LandingPage from './landing/LandingPage'
import { Atmosphere } from './landing/Atmosphere'
import { AppIcon } from './landing/ui'
import { Nav } from './landing/Sections'
import Demo from './Demo'
import Try from './Try'
import Chooser from './Chooser'
import { scrollToEl, scrollToY, startSmoothScroll } from './smooth'

const store = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } },
}
export { store }

type Theme = 'dark' | 'light'

// How many in-site page changes happened in this tab, so a "close" can go back inside the site instead of leaving it.
export const navHistory = { count: 0 }

// Hash routes (#/, #/demo, #/demo?story=1) so the static build works on any host without rewrites.
function useHash() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const on = () => { navHistory.count++; setHash(window.location.hash); if (!window.location.hash.includes('#how')) scrollToY(0, false) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

export function Mark({ className = 'brand-mark' }: { className?: string }) {
  // approved app icon (Figma "App icon 160"); a hairline ring keeps it visible on the dark nav
  return (
    <span className={className} style={{ display: 'inline-flex', borderRadius: '22.5%', boxShadow: '0 0 0 1px rgba(226,236,246,0.22)' }} aria-hidden="true">
      <AppIcon size={30} />
    </span>
  )
}

/** Marks <html> while the demo page is shown, so the page background can sit behind the atmosphere. */
function AppPage() {
  useEffect(() => {
    const html = document.documentElement
    html.dataset.page = 'app'
    return () => { if (html.dataset.page === 'app') delete html.dataset.page }
  }, [])
  return null
}

function Site() {
  useEffect(() => { startSmoothScroll() }, [])

  // One theme for the whole site: light until the visitor uses the nav switch, then their stored choice on every page
  // (opening Showcase or Try it never flips it). index.html applies the same rule before first paint.
  const [chosen, setThemeState] = useState<Theme | null>(() => { const t = store.get('innate.theme'); return t === 'light' || t === 'dark' ? t : null })
  const setTheme = (next: Theme) => { setThemeState(next); store.set('innate.theme', next) }

  const hash = useHash()
  const [path, query] = hash.replace(/^#/, '').split('?')
  const isDemo = path.startsWith('/demo')
  const theme: Theme = chosen ?? 'light'
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0A1522' : '#EEF4FA')
  }, [theme])
  const sv = new URLSearchParams(query ?? '').get('story') // 1 = remote (old links), remote, stolen, coached
  const storyCase: StoryCase | null = sv === 'stolen' || sv === 'coached' ? sv : sv === '1' || sv === 'remote' ? 'remote' : null
  const choose = new URLSearchParams(query ?? '').get('choose') === '1'

  useEffect(() => {
    if (!isDemo && hash.includes('#how')) scrollToEl(document.getElementById('how'))
  }, [hash, isDemo])

  return (
    <>
      {isDemo ? (
        <>
          <AppPage />
          <div className="app-atmos" aria-hidden="true">{theme === 'dark' ? <Atmosphere dark /> : <Atmosphere />}</div>
          {/* the landing's header, fixed on top */}
          <div className="lp lp-bar"><Nav page="demo" theme={theme} onTheme={toggleTheme} /></div>
          <main id="content" tabIndex={-1} style={{ outline: 'none' }}><Demo key={String(storyCase)} storyCase={storyCase} />{choose && <DemoChoice />}</main>
        </>
      ) : (
        <LandingPage theme={theme} onTheme={toggleTheme} />
      )}
    </>
  )
}

// #/finale: the hidden stage copy of Try it for the final-round pitch (admin accounts only, linked from nowhere).
// Try it (#/try, the phone app; old #/collect links are sent there by entry.ts) and Start (#/start, the phone chooser) are standalone pages (no site nav, footer or smooth scroll), so they are routed before the site mounts.
export default function App() {
  // The language lives here so the standalone Try it and Start pages follow the same language as the site.
  // Try it is mostly used by Vietnamese testers, so those pages default to Vietnamese until they pick a language.
  const [lang, setLang] = useState<Lang>(() => {
    const saved = store.get('innate.lang')
    return saved === 'vi' || saved === 'en' ? saved : /^#\/(try|collect|start)/.test(window.location.hash) ? 'vi' : 'en'
  })
  useEffect(() => { document.documentElement.lang = lang; store.set('innate.lang', lang) }, [lang])
  const hash = useHash()
  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {/^#\/(try|collect)(\?|$)/.test(hash) ? <Try /> : /^#\/finale(\?|$)/.test(hash) ? <Try finale /> : hash.startsWith('#/start') ? <Chooser /> : <Site />}
    </LangContext.Provider>
  )
}
