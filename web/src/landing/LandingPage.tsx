import { useEffect } from 'react'
import './landing.css'
import { HowItWorks } from './HowItWorks'
import { Decisions, DemoPaths, Developers, FinalCta, Footer, Hero, Nav, Personas, Privacy } from './Sections'
import { SignalDemo } from './SignalDemo'

// Landing (#/), in the style of the 24/11 Next.js landing, Holst colours, Figma logo + fonts.
// The demo (#/demo) and story (#/demo?story=1) pages keep their own shell in App.tsx.
export default function LandingPage({ theme, onTheme }: { theme: 'light' | 'dark'; onTheme: () => void }) {
  useEffect(() => {
    const html = document.documentElement
    html.dataset.page = 'landing'
    return () => { delete html.dataset.page }
  }, [])
  return (
    <div className="lp">
      <Nav theme={theme} onTheme={onTheme} />
      <main id="content" tabIndex={-1} style={{ outline: 'none' }}>
        <Hero dark={theme === 'dark'} />
        <SignalDemo />
        <DemoPaths />
        <Personas />
        <Decisions />
        <HowItWorks />
        <Privacy />
        <Developers />
        <FinalCta />
      </main>
      <Footer dark={theme === 'dark'} />
    </div>
  )
}
