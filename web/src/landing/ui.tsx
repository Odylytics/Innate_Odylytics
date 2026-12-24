import type { ComponentProps, CSSProperties, MouseEvent, ReactNode } from 'react'
import { useT } from '../i18n'
import { scrollToY } from '../smooth'

/** A string in both languages. The landing follows the site-wide EN/VI switch. */
export type TT = { en: string; vi: string }
export function useL() {
  const { lang } = useT()
  return (s: TT) => s[lang]
}

export const API_DOCS = 'https://nhip-api-taupe.vercel.app/docs'

/* ───── Brand (Figma "Innate / Brand identity kit": logo + fonts; colours from the Holst guideline) ───── */

/** Symbol mark: the gesture stroke that draws "in", with the i-dot. Paths copied from the Figma vectors. */
export function Mark({ size = 32, className = '', animate = false, dot = 'currentColor' }: { size?: number; className?: string; animate?: boolean; dot?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40.56 40.5" fill="none" aria-hidden="true" className={className}>
      <path
        d="M3.96 15.6V28.2C3.96 33.6 6.66 37.2 9.96 37.2C13.26 37.2 15.96 33.6 15.96 28.2V22.2C15.96 15 19.875 10.8 24.66 10.8C29.445 10.8 33.36 15 33.36 22.2V30.6C33.36 34.5 34.92 37.2 37.26 37.2"
        stroke="currentColor"
        strokeWidth="6.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animate ? 'animate-draw' : undefined}
        style={animate ? ({ '--len': 90 } as CSSProperties) : undefined}
      />
      <path d="M5.05065 8.78429C7.25473 8.31579 8.63378 6.01787 8.13084 3.65172C7.6279 1.28557 5.43343 -0.252778 3.22935 0.215713C1.02526 0.684205 -0.353783 2.98213 0.149156 5.34828C0.652096 7.71443 2.84657 9.25278 5.05065 8.78429Z" fill={dot} />
    </svg>
  )
}

/** Approved app icon, exact Figma vector ("App icon 160", node 25:17): #071A1C tile with r = 36/160,
 *  white gesture stroke, mint dot; symbol 89.73 × 89.6 placed at (35.135, 35.2). Also public/brand/app-icon.svg. */
export const BRAND_INK = '#071A1C'
export function AppIcon({ size = 40, className = '', title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" fill="none" className={`shrink-0 ${className}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <rect width="160" height="160" rx="36" fill={BRAND_INK} />
      <g transform="translate(35.135 35.2)">
        <path d="M8.76062 34.5129V62.3876C8.76062 74.3339 14.7338 82.2981 22.0343 82.2981C29.3348 82.2981 35.308 74.3339 35.308 62.3876V49.1139C35.308 33.1855 43.969 23.894 54.5548 23.894C65.1405 23.894 73.8016 33.1855 73.8016 49.1139V67.6971C73.8016 76.325 77.2528 82.2981 82.4295 82.2981" stroke="#FFFFFF" strokeWidth="14.601" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.1734 19.4347C16.0495 18.3982 19.1003 13.3146 17.9877 8.07999C16.875 2.84542 12.0203 -0.557845 7.14421 0.47859C2.26817 1.51502 -0.782664 6.59868 0.329978 11.8333C1.44262 17.0678 6.29741 20.4711 11.1734 19.4347Z" fill="#63E6BE" />
      </g>
    </svg>
  )
}

/** The logo: "innate" with the gesture stroke as its first two letters (never retyped in a font).
 *  Letters in currentColor, mint dot. Same vector as public/brand/lockup.svg. */
export function Wordmark({ height = 24, className = '' }: { height?: number; className?: string }) {
  return (
    <svg height={height} width={(height * 283.5) / 68.3} viewBox="17 15.7 283.5 68.3" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 42V63C24 72 28.5 78 34 78C39.5 78 44 72 44 63V53C44 41 50.525 34 58.5 34C66.475 34 73 41 73 53V67C73 73.5 75.6 78 79.5 78" strokeWidth="11" />
        <path transform="translate(11.83 12) scale(1.1)" d="M79 60V36C79 26 85 20 93 20C101 20 107 26 107 34V60M166 40A19.5 19.5 0 1 0 127 40A19.5 19.5 0 1 0 166 40M166 20V60M189 10V50C189 57 193 60 199 60M181 20H199M218 40H257A19.5 19.5 0 1 0 251.3 53.8" strokeWidth="9.8" />
      </g>
      <ellipse cx="24.3" cy="23.5" rx="6.8" ry="7.3" transform="rotate(-12 24.3 23.5)" fill="#63E6BE" />
    </svg>
  )
}

/** The logo with its accessible name. */
export function Logo({ dark = false, height = 28 }: { dark?: boolean; height?: number }) {
  return (
    <span className="inline-flex items-center" style={{ color: dark ? '#FFFFFF' : BRAND_INK }}>
      <Wordmark height={height} />
      <span className="sr-only">Innate</span>
    </span>
  )
}

/* ───── Layout helpers ───── */

/** In-page link: the router owns the hash (#/…), so scroll instead of navigating. */
export function jump(id: string) {
  return (e: MouseEvent) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    const head = document.getElementById('lp-head')?.getBoundingClientRect().height ?? 100
    scrollToY(Math.max(0, window.scrollY + el.getBoundingClientRect().top - head - 16))
  }
}

export function Eyebrow({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-2 font-sans text-[11px] font-bold uppercase tracking-[0.14em] ${dark ? 'text-mint' : 'text-teal'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dark ? 'bg-mint' : 'bg-jade'}`} />
      {children}
    </p>
  )
}

export function SectionHead({ eyebrow, title, lead, dark = false, center = false }: { eyebrow: string; title: ReactNode; lead?: ReactNode; dark?: boolean; center?: boolean }) {
  return (
    <div className={`max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <h2 className={`mt-4 font-display text-[34px] font-semibold leading-[1.1] tracking-tight md:text-[44px] ${dark ? 'text-canvas' : 'text-ink'}`}>{title}</h2>
      {lead && <p className={`mt-5 text-lg leading-relaxed ${dark ? 'text-canvas/70' : 'text-teal'}`}>{lead}</p>}
    </div>
  )
}

type ButtonProps = ComponentProps<'a'> & { variant?: 'primary' | 'ghost' | 'light' | 'glass' }

export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonProps) {
  const styles = {
    primary: 'bg-ink text-canvas hover:bg-navy',
    ghost: 'border border-line bg-surface text-ink hover:border-jade',
    light: 'bg-mint text-ink hover:bg-canvas',
    glass: 'bg-canvas/10 text-canvas hover:bg-canvas/20',
  }[variant]
  return (
    <a className={`inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full px-6 text-[15px] font-semibold transition-colors ${styles} ${className}`} {...rest}>
      {children}
    </a>
  )
}

export function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export type Action = 'allow' | 'step_up' | 'hold'

export const ACTION_STYLE: Record<Action, { label: TT; dot: string; chip: string; color: string }> = {
  allow: { label: { en: 'Allow', vi: 'Cho qua' }, dot: 'bg-jade', chip: 'bg-mist text-jade-ink', color: 'var(--color-jade)' },
  step_up: { label: { en: 'Ask again', vi: 'Xác thực thêm' }, dot: 'bg-stepup', chip: 'bg-stepup/20 text-[#7a5717]', color: 'var(--color-stepup)' },
  hold: { label: { en: 'Hold', vi: 'Giữ lệnh' }, dot: 'bg-hold', chip: 'bg-hold/15 text-[#8c3a30]', color: 'var(--color-hold)' },
}
