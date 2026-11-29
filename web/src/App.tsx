import { useEffect, useState } from 'react'
import { LangContext, type Lang } from './i18n'
import DemoChoice from './DemoChoice'
import type { StoryCase } from './story'
import Footer from './Footer'
import LandingPage from './landing/LandingPage'
import { Atmosphere } from './landing/Atmosphere'
import { AppIcon } from './landing/ui'
import { Nav } from './landing/Sections'
import Demo from './Demo'
import Collect from './Collect'
import Chooser from './Chooser'
import Ops from './Ops'
import { scrollToEl, scrollToY, startSmoothScroll } from './smooth'

const store = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } },
}
export { store }

type Theme = 'dark' | 'light'

// Hash routes (#/, #/demo, #/demo?story=1) so the static build works on any host without rewrites.
function useHash() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const on = () => { setHash(window.location.hash); if (!window.location.hash.includes('#how')) scrollToY(0, false) }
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

/** Marks <html> while a demo/ops page is shown, so the page background can sit behind the atmosphere. */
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

  // dark by default (DEMO_DESIGN_RULES.md); index.html applies the stored choice before first paint
  const [chosen, setThemeState] = useState<Theme>(() => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'))
  const setTheme = (next: Theme) => { setThemeState(next); store.set('innate.theme', next) }

  const hash = useHash()
  const [path, query] = hash.replace(/^#/, '').split('?')
  const isDemo = path.startsWith('/demo')
  const isOps = path.startsWith('/ops')
  // The landing page and the ops dashboard are always light (same colours as the landing); only the demo has the dark/light switch.
  const theme: Theme = isDemo ? chosen : 'light'
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0A1522' : '#EEF4FA')
  }, [theme])
  const sv = new URLSearchParams(query ?? '').get('story') // 1 = remote (old links), remote, stolen
  const storyCase: StoryCase | null = sv === 'stolen' ? 'stolen' : sv === '1' || sv === 'remote' ? 'remote' : null
  const choose = new URLSearchParams(query ?? '').get('choose') === '1'

  useEffect(() => {
    if (!isDemo && !isOps && hash.includes('#how')) scrollToEl(document.getElementById('how'))
  }, [hash, isDemo, isOps])

  return (
    <>
      {isDemo || isOps ? (
        <>
          <AppPage />
          <div className="app-atmos" aria-hidden="true">{theme === 'dark' ? <Atmosphere dark /> : <Atmosphere />}</div>
          {/* the landing's header, fixed on top; the dark/light switch only exists on the demo */}
          <div className="lp lp-bar"><Nav current={isDemo ? '/demo' : '/ops'} theme={theme} onTheme={isDemo ? () => setTheme(theme === 'dark' ? 'light' : 'dark') : undefined} /></div>
          <main id="content" tabIndex={-1} style={{ outline: 'none' }}>{isDemo ? <><Demo key={String(storyCase)} storyCase={storyCase} />{choose && <DemoChoice />}</> : <Ops />}</main>
          {!isDemo && <Footer />}
        </>
      ) : (
        <LandingPage />
      )}
    </>
  )
}

// #/collect (phone-only) and #/start (the phone chooser) are standalone pages (no site nav, footer or smooth scroll), so it is routed before the site mounts.
export default function App() {
  // The language lives here so the standalone collection page follows the same language as the site.
  // The collection page is for Vietnamese volunteers, so it defaults to Vietnamese until they pick a language.
  const [lang, setLang] = useState<Lang>(() => {
    const saved = store.get('innate.lang')
    return saved === 'vi' || saved === 'en' ? saved : /^#\/(collect|start)/.test(window.location.hash) ? 'vi' : 'en'
  })
  useEffect(() => { document.documentElement.lang = lang; store.set('innate.lang', lang) }, [lang])
  const hash = useHash()
  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {hash.startsWith('#/collect') ? <Collect /> : hash.startsWith('#/start') ? <Chooser /> : <Site />}
    </LangContext.Provider>
  )
}
