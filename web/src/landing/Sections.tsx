import { useContext, useEffect, useState, type MouseEvent } from 'react'
import { LangContext } from '../i18n'
import { Atmosphere } from './Atmosphere'
import { HeroDevice } from './HeroDevice'
import { ACTION_STYLE, AppIcon, Arrow, Button, Eyebrow, jump, Logo, SectionHead, useL, type Action, type TT } from './ui'

/* ───────────── Nav (shared by every page except the phone-only #/try) ───────────── */
export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useContext(LangContext)
  return (
    <div className={`flex rounded-full border p-0.5 text-[12px] font-bold ${dark ? 'border-white/15 bg-white/5' : 'border-line bg-surface'}`} role="group" aria-label="Language">
      {(['vi', 'en'] as const).map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={lang === k}
          onClick={() => setLang(k)}
          className={`h-7 rounded-full px-2.5 uppercase transition-colors ${lang === k ? (dark ? 'bg-[#eef4fa] text-[#0d1b2a]' : 'bg-ink text-canvas') : dark ? 'text-white/70 hover:text-white' : 'text-teal hover:text-ink'}`}
        >
          {k}
        </button>
      ))}
    </div>
  )
}

// Pages (Tom, 29/11; 30/11): Overview = this landing, Try it = the real phone app (#/try; a laptop gets a QR code to open it on a phone),
// the Demo button = the 2-minute demo (#/demo?story=1). The #/demo pages ('demo') have no link of their own in the bar.
export type NavPage = 'overview' | 'demo' | 'try'
const PAGE_LINKS: [NavPage, string, TT][] = [
  ['overview', '#/', { en: 'Overview', vi: 'Tổng quan' }],
  ['try', '#/try', { en: 'Try it', vi: 'Dùng thử' }],
]
// the header's call to action: the 2-minute demo (the Showcase story)
const CTA: [string, TT] = ['#/demo?choose=1', { en: 'Demo', vi: 'Demo' }]

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {open ? (
        <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  )
}

function ThemeIcon({ dark }: { dark: boolean }) {
  return dark ? (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 1.8v2.2M10 16v2.2M1.8 10H4M16 10h2.2M4.2 4.2l1.6 1.6M14.2 14.2l1.6 1.6M4.2 15.8l1.6-1.6M14.2 5.8l1.6-1.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * One header for the landing and demo pages.
 * `page` marks the current link; `theme` + `onTheme` add the dark/light switch and tint the bar when the site is dark.
 */
export function Nav({ page = 'overview', theme = 'light', onTheme }: { page?: NavPage; theme?: 'light' | 'dark'; onTheme?: () => void }) {
  const l = useL()
  const [open, setOpen] = useState(false)
  const dark = theme === 'dark'
  useEffect(() => { setOpen(false) }, [page])

  // Close on Escape, and when the viewport grows past the breakpoint where the inline links show.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const mq = window.matchMedia('(min-width: 768px)')
    const onMq = () => { if (mq.matches) setOpen(false) }
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => { window.removeEventListener('keydown', onKey); mq.removeEventListener('change', onMq) }
  }, [open])

  // on the landing the logo scrolls back to the top; elsewhere it is a plain link home
  const home = (e: MouseEvent) => { setOpen(false); if (page === 'overview') jump('top')(e) }
  const round = `flex h-10 w-10 items-center justify-center rounded-full border ${dark ? 'border-white/15 bg-white/5 text-white' : 'border-line bg-surface text-ink'}`
  const themeLabel = dark ? l({ en: 'Switch to light theme', vi: 'Chuyển sang giao diện sáng' }) : l({ en: 'Switch to dark theme', vi: 'Chuyển sang giao diện tối' })

  return (
    <header id="lp-head" className="sticky top-0 z-50">
      <nav className={`border-b backdrop-blur-md ${dark ? 'border-white/10 bg-[#0a1522]/70' : 'border-line/60 bg-white/60'}`} aria-label="Main">
        {/* from md, three columns with the outer two equal: the page links sit in the exact centre of the bar whatever the language.
            Below md the links move into the menu and a plain row lets the buttons use the room the logo leaves (360 px phones) */}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 md:grid md:grid-cols-[1fr_auto_1fr]">
          <a href="#/" onClick={home} aria-label="Innate" className="shrink-0 justify-self-start">
            <Logo dark={dark} />
          </a>
          <div className={`hidden items-center gap-7 text-[15px] font-medium md:flex ${dark ? 'text-white/70' : 'text-teal'}`}>
            {PAGE_LINKS.map(([key, href, label]) => {
              const on = key === page
              return (
                <a key={key} href={href} onClick={key === 'overview' ? home : undefined} aria-current={on ? 'page' : undefined}
                  className={`whitespace-nowrap ${dark ? 'hover:text-white' : 'hover:text-ink'} ${on ? (dark ? 'text-white' : 'text-ink') : ''}`}>{l(label)}</a>
              )
            })}
          </div>
          <div className="col-start-3 flex items-center gap-2 justify-self-end sm:gap-3">
            {/* below 640 px the language switch moves into the menu so the bar fits a 360 px phone */}
            <div className="hidden sm:block"><LangSwitch dark={dark} /></div>
            {onTheme && (
              <button type="button" className={round} onClick={onTheme} aria-label={themeLabel} title={themeLabel}>
                <ThemeIcon dark={dark} />
              </button>
            )}
            <Button href={CTA[0]} variant={dark ? 'light' : 'primary'} className="!h-10 !px-4 text-sm sm:!px-5">
              {l(CTA[1])}
            </Button>
            <button
              type="button"
              className={`${round} md:hidden`}
              aria-expanded={open}
              aria-controls="lp-menu"
              aria-label={open ? l({ en: 'Close menu', vi: 'Đóng menu' }) : l({ en: 'Open menu', vi: 'Mở menu' })}
              onClick={() => setOpen((v) => !v)}
            >
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
        {open && (
          <div id="lp-menu" className={`border-t md:hidden ${dark ? 'border-white/10 bg-[#0a1522]/95' : 'border-line/80 bg-surface/95'}`}>
            <ul className="mx-auto grid max-w-6xl gap-1 px-5 py-3 sm:grid-cols-2">
              {PAGE_LINKS.map(([key, href, label]) => (
                <li key={key}>
                  <a href={href} onClick={key === 'overview' ? home : () => setOpen(false)} aria-current={key === page ? 'page' : undefined} className={`flex min-h-12 items-center rounded-xl px-3 text-[16px] font-medium ${dark ? 'text-white hover:bg-white/5' : 'text-ink hover:bg-canvas'}`}>{l(label)}</a>
                </li>
              ))}
              <li className="flex min-h-12 items-center px-3 sm:hidden"><LangSwitch dark={dark} /></li>
            </ul>
          </div>
        )}
      </nav>
    </header>
  )
}

/* ───────────── 01 Hero ───────────── */
export function Hero({ dark = false }: { dark?: boolean }) {
  const l = useL()
  const { lang } = useContext(LangContext)
  return (
    <section id="top" className="lp-hero relative -mt-[var(--lp-head)] overflow-hidden px-5 pb-24 pt-[calc(var(--lp-head)+2rem)] sm:pt-[calc(var(--lp-head)+2.5rem)] md:pb-32 md:pt-[calc(var(--lp-head)+3.5rem)] lg:flex lg:min-h-[min(100svh,60rem)] lg:items-center lg:pb-36 lg:pt-[calc(var(--lp-head)+5rem)] xl:pb-40">
      {/* pale-blue atmosphere that fades into the white page inside the hero (no seam) */}
      <Atmosphere dark={dark} />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 md:grid-cols-[1.05fr_1fr] md:gap-8 lg:gap-16">
        <div className="animate-float-up">
          <a href="#how" onClick={jump('how')} className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface/80 py-1 pl-1 pr-3 text-[13px] text-teal sm:pr-4">
            <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-jade-ink">{l({ en: 'Behavioral AI', vi: 'AI hành vi' })}</span>
            <span className="truncate">{l({ en: 'Human or bot? Owner or not?', vi: 'Người hay máy? Chủ hay không?' })}</span> <Arrow />
          </a>
          <h1 className="mt-5 font-display text-[38px] font-semibold leading-[1.06] tracking-tight text-ink sm:text-[48px] md:mt-6 md:text-[44px] lg:mt-8 lg:text-[58px] xl:text-[72px]">
            {/* the Vietnamese line is shorter: break it so it takes as many lines as the English one at every width
                (2 at sm, 3 at xl), keeping the hero the same height and the phone in the same place in both languages */}
            {lang === 'en' ? 'Your behavior is your ' : <>Hành vi <br className="hidden xl:inline" />của bạn <br className="hidden sm:inline md:hidden" />là <br className="hidden xl:inline" /></>}
            <span className="whitespace-nowrap text-jade">{l({ en: 'signature.', vi: 'chữ ký.' })}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-teal md:mt-5 lg:mt-7 lg:text-xl xl:text-[22px]">
            {l({
              en: 'Innate reads the rhythm behind every tap, swipe and transfer, quietly checking that a real person, the owner, is behind the transfer, and asking for more when it is not.',
              vi: 'Innate đọc nhịp đằng sau mỗi lần chạm, vuốt và chuyển tiền, lặng lẽ kiểm chứng người đang chuyển tiền là người thật và đúng chủ, và hỏi thêm khi không phải.',
            })}
          </p>
          {/* one action group: equal-width stack on phones and in the narrow tablet column, a row elsewhere */}
          <div className="mt-6 grid gap-2.5 sm:flex sm:flex-wrap sm:gap-3 md:grid md:gap-2.5 lg:mt-10 lg:flex lg:gap-3">
            <Button href="#/demo?choose=1" className="justify-center">
              {l({ en: 'Watch the 2-minute demo', vi: 'Xem demo 2 phút' })} <Arrow />
            </Button>
            <Button href="#/try" variant="ghost" className="justify-center">
              {l({ en: 'Try it', vi: 'Dùng thử' })}
            </Button>
          </div>
          <div className="mt-8 hidden flex-wrap gap-2 sm:flex lg:mt-10">
            {[
              { en: 'Human signal', vi: 'Tín hiệu người thật' },
              { en: 'Quiet security', vi: 'Bảo vệ lặng lẽ' },
              { en: 'Explainable by default', vi: 'Giải thích được' },  // short enough to keep the three tags on one row on a tablet, like the English
            ].map((t) => (
              <span key={t.en} className="rounded-full border border-line bg-surface/60 px-3 py-1.5 text-[12px] font-semibold text-teal">{l(t)}</span>
            ))}
          </div>
        </div>
        <HeroDevice />
      </div>
    </section>
  )
}

/* ───────────── Full demo (Showcase = the story, Try it = the wallet) ───────────── */
export function DemoPaths() {
  const l = useL()
  const paths: { href: string; tag: TT; title: TT; body: TT; cta: TT; dark?: boolean }[] = [
    {
      href: '#/demo?choose=1',
      tag: { en: '~2 min · with sound', vi: '~2 phút · có âm thanh' },
      title: { en: 'Watch the story', vi: 'Xem tình huống' },
      body: {
        en: 'Malware types Hà’s PIN, a colleague fails the face scan and uses the PIN he saw, and a fake officer talks Hà into paying. Three causes, three different checks. Static walkthrough, all simulated.',
        vi: 'Mã độc gõ PIN của Hà, đồng nghiệp quét mặt không được nên dùng mã PIN đã nhìn lén, và “công an” giả dụ Hà tự chuyển tiền. Ba nguyên nhân, ba cách kiểm tra. Bản minh hoạ tĩnh, tất cả là mô phỏng.',
      },
      cta: { en: 'Play the story', vi: 'Xem tình huống' },
      dark: true,
    },
    {
      href: '#/demo',
      tag: { en: 'Static demo', vi: 'Demo tĩnh' },
      title: { en: 'Attack the wallet', vi: 'Tấn công ví demo' },
      body: {
        en: 'Hà’s rhythm is already set. Press a case and see which check Innate picks: a face scan, a few questions, or bank staff.',
        vi: 'Nhịp của Hà đã được đăng ký sẵn. Bấm một trường hợp để xem Innate chọn cách kiểm tra nào: quét mặt, hỏi vài câu, hay nhân viên ngân hàng.',
      },
      cta: { en: 'Open the wallet', vi: 'Mở ví demo' },
    },
  ]
  return (
    <section id="demo" className="px-5 py-10 md:py-14 lg:py-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow={l({ en: '03 · The full demo', vi: '03 · Demo đầy đủ' })}
          title={l({ en: 'One wallet, three people, one PIN.', vi: 'Một ví, ba người, một mã PIN.' })}
          lead={l({
            en: 'The box above is the signal. The demo is the product: a wallet walkthrough; the live scoring runs on the phone app.',
            vi: 'Ô phía trên là tín hiệu. Demo là sản phẩm: một ví minh hoạ; chấm điểm thật chạy trên app điện thoại.',
          })}
        />
        <div className="mt-10 grid gap-5 md:mt-14 md:grid-cols-2">
          {paths.map((p) => (
            <a
              key={p.href}
              href={p.href}
              className={`group flex flex-col rounded-[var(--radius-card)] p-7 transition-transform hover:-translate-y-1 ${p.dark ? 'bg-ink text-canvas' : 'border border-line bg-canvas/70 text-ink'}`}
            >
              <p className={`font-mono text-[11px] uppercase tracking-wider ${p.dark ? 'text-mint' : 'text-teal'}`}>{l(p.tag)}</p>
              <h3 className={`mt-4 font-display text-2xl font-semibold ${p.dark ? 'text-canvas' : 'text-ink'}`}>{l(p.title)}</h3>
              <p className={`mt-3 flex-1 text-[15px] leading-relaxed ${p.dark ? 'text-canvas/70' : 'text-teal'}`}>{l(p.body)}</p>
              <span className={`mt-8 inline-flex items-center gap-2 text-[15px] font-semibold ${p.dark ? 'text-mint' : 'text-ink'}`}>
                {l(p.cta)} <span className="transition-transform group-hover:translate-x-1"><Arrow /></span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ───────────── 04 Human vs bot vs impostor ───────────── */
type Persona = { who: TT; tag: TT; holds: number[]; gaps: number[]; spread: number; action: Action; signal: TT; body: TT }

const PERSONAS: Persona[] = [
  {
    who: { en: 'The owner', vi: 'Chủ ví' },
    tag: { en: 'Human · matches', vi: 'Người thật · khớp' },
    holds: [95, 110, 88, 102],
    gaps: [180, 210, 160],
    spread: 1,
    action: 'allow',
    signal: { en: 'Familiar rhythm, familiar thumb', vi: 'Nhịp quen, ngón tay quen' },
    body: {
      en: 'Same pace, same habit of landing a little up and to the right. Innate stays invisible.',
      vi: 'Cùng tốc độ, cùng thói quen chạm hơi lệch lên trên bên phải. Innate hoàn toàn vô hình.',
    },
  },
  {
    who: { en: 'Someone who knows the PIN', vi: 'Người biết mã PIN' },
    tag: { en: 'Human · not the owner', vi: 'Người thật · không phải chủ' },
    holds: [130, 145, 120, 138],
    gaps: [320, 290, 350],
    spread: 1,
    action: 'step_up',
    signal: { en: 'Right PIN, wrong hands', vi: 'Đúng PIN, sai bàn tay' },
    body: {
      en: 'A shoulder-surfer types 40% slower and lands left. The PIN is correct; the rhythm is not.',
      vi: 'Người nhìn lén gõ chậm hơn 40% và chạm lệch trái. Mã PIN đúng, nhưng nhịp thì không.',
    },
  },
  {
    who: { en: 'Remote-control malware', vi: 'Mã độc điều khiển từ xa' },
    tag: { en: 'Not a human finger', vi: 'Không phải ngón tay người' },
    holds: [60, 60, 60, 60],
    gaps: [140, 140, 140],
    spread: 0,
    action: 'hold',
    signal: { en: 'Too even, too exact', vi: 'Quá đều, quá chính xác' },
    body: {
      en: 'Accessibility-abuse malware taps with machine timing on the exact centre of every key.',
      vi: 'Mã độc lạm dụng Trợ năng chạm với nhịp của máy, trúng chính giữa mọi phím.',
    },
  },
]

function RhythmStrip({ p }: { p: Persona }) {
  const total = p.holds.reduce((a, b) => a + b, 0) + p.gaps.reduce((a, b) => a + b, 0)
  const starts = p.holds.map((_, i) => p.holds.slice(0, i).reduce((a, h, j) => a + h + (p.gaps[j] ?? 0), 0))
  return (
    <svg viewBox="0 0 300 64" className="h-16 w-full" aria-hidden="true">
      <line x1="0" y1="32" x2="300" y2="32" stroke="var(--color-line)" strokeDasharray="2 4" />
      {p.holds.map((h, i) => (
        <rect key={i} x={(starts[i] / total) * 300} y={14} width={(h / total) * 300} height={36} rx={6} fill={ACTION_STYLE[p.action].color} />
      ))}
    </svg>
  )
}

function TapScatter({ spread, action }: { spread: number; action: Action }) {
  const pts = [[0.14, -0.1], [0.2, -0.03], [0.08, -0.16], [0.17, -0.07], [0.24, -0.12], [0.11, -0.02]]
  const sign = action === 'step_up' ? -1 : 1
  return (
    <svg viewBox="-50 -35 100 70" className="h-20 w-28 shrink-0" aria-hidden="true">
      <rect x="-48" y="-33" width="96" height="66" rx="14" fill="var(--color-surface)" stroke="var(--color-line)" />
      <circle cx="0" cy="0" r="1.6" fill="var(--color-ink)" opacity="0.25" />
      {pts.map(([dx, dy], i) => (
        <circle key={i} cx={sign * dx * 100 * spread} cy={-sign * dy * 70 * spread} r={4} fill={ACTION_STYLE[action].color} opacity={spread ? 0.8 : 0.4} />
      ))}
    </svg>
  )
}

export function Personas() {
  const l = useL()
  return (
    <section id="signals" className="px-5 py-10 md:py-14 lg:py-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow={l({ en: '04 · Human vs bot vs impostor', vi: '04 · Người, máy hay kẻ mạo danh' })}
          title={l({ en: 'Same phone. Same PIN. Three very different hands.', vi: 'Cùng điện thoại. Cùng PIN. Ba bàn tay rất khác nhau.' })}
          lead={l({
            en: 'Passwords, OTPs and device checks all say “yes” in these three cases. The rhythm of the hand tells them apart.',
            vi: 'Mật khẩu, OTP và kiểm tra thiết bị đều nói “được” trong cả ba trường hợp. Nhịp của bàn tay thì phân biệt được.',
          })}
        />
        <div className="mt-10 grid gap-5 md:mt-14 lg:grid-cols-3">
          {PERSONAS.map((p) => {
            const s = ACTION_STYLE[p.action]
            return (
              // lg: each card spans 4 shared rows (header, rhythm panel, signal, body) so they line up across the three cards
              <article key={p.who.en} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-teal">{l(p.tag)}</p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-ink">{l(p.who)}</h3>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-bold ${s.chip}`}>{l(s.label)}</span>
                </div>
                <div className="mt-6 rounded-2xl bg-canvas p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-teal">{l({ en: 'PIN rhythm', vi: 'Nhịp PIN' })}</p>
                  <RhythmStrip p={p} />
                  <div className="mt-2 flex items-center gap-4">
                    <TapScatter spread={p.spread} action={p.action} />
                    <p className="font-mono text-[11px] leading-relaxed text-teal">
                      {l({ en: 'hold', vi: 'giữ' })} {Math.min(...p.holds)}–{Math.max(...p.holds)} ms
                      <br />
                      {l({ en: 'gap', vi: 'nghỉ' })} {Math.min(...p.gaps)}–{Math.max(...p.gaps)} ms
                      <br />
                      {p.spread ? l({ en: 'off-centre taps', vi: 'chạm lệch tâm' }) : l({ en: 'dead-centre taps', vi: 'chạm trúng tâm' })}
                    </p>
                  </div>
                </div>
                <p className="mt-6 font-semibold text-ink">{l(p.signal)}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-teal">{l(p.body)}</p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ───────────── Three decisions ───────────── */
export function Decisions() {
  const l = useL()
  const items: { a: Action; when: TT; body: TT }[] = [
    { a: 'allow', when: { en: 'risk < 0.35, both checks pass', vi: 'rủi ro < 0.35, qua cả hai rào' }, body: { en: 'The owner, behaving like the owner. No prompts, no extra steps: security you never notice.', vi: 'Chủ ví, thao tác như chính mình. Không hỏi thêm, không thêm bước: bảo vệ mà bạn không hề nhận ra.' } },
    { a: 'step_up', when: { en: '0.35 – 0.55, or one check fails', vi: '0.35 – 0.55, hoặc rớt một rào' }, body: { en: 'Something is off: the risk is in the middle, or the human or owner score alone is under 50%. One more check before the money moves, chosen by the suspected cause: a face scan if it may be someone else, a few questions if the bank app sees signs that the owner is being pressured.', vi: 'Có gì đó lạ: rủi ro ở mức giữa, hoặc riêng điểm người thật hay khớp chủ ví dưới 50%. Kiểm tra thêm một bước trước khi chuyển tiền, chọn theo nguyên nhân: quét khuôn mặt nếu nghi là người khác, hỏi vài câu nếu ứng dụng ngân hàng thấy dấu hiệu chủ ví bị dẫn dắt.' } },
    { a: 'hold', when: { en: 'risk > 0.55 or bot', vi: 'rủi ro > 0.55 hoặc bot' }, body: { en: 'Pause the transfer and pass it to bank staff, who contact the owner another way. Innate suggests; it never locks an account on its own.', vi: 'Tạm giữ lệnh và chuyển cho nhân viên ngân hàng, họ liên hệ chủ ví qua kênh khác. Innate chỉ đề xuất, không bao giờ tự khoá tài khoản.' } },
  ]
  return (
    <section className="px-5 py-10 md:py-14 lg:py-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow={l({ en: '05 · Three decisions', vi: '05 · Ba quyết định' })}
          title={l({ en: 'Not a wall. A graded, human-centred response.', vi: 'Không phải bức tường. Một phản hồi có mức độ, lấy con người làm trung tâm.' })}
          lead={l({
            en: 'The score is a risk signal that sits beside PIN, OTP and face, never a replacement. Thresholds are configurable per partner: a small change shifts the balance between safety and friction, so it belongs in your hands.',
            vi: 'Điểm số là tín hiệu rủi ro đi cùng PIN, OTP và khuôn mặt, không thay thế chúng. Ngưỡng do từng đối tác tự chỉnh: một thay đổi nhỏ dịch chuyển cân bằng giữa an toàn và phiền hà, nên quyền đó thuộc về bạn.',
          })}
        />

        <div className="mt-10 md:mt-14 rounded-[var(--radius-card)] border border-line bg-surface p-6 md:p-8">
          <div className="flex justify-between font-mono text-[12px] text-teal">
            <span>0.00</span>
            <span>{l({ en: 'risk score', vi: 'điểm rủi ro' })}</span>
            <span>1.00</span>
          </div>
          <div className="relative mt-3 flex h-4 overflow-hidden rounded-full">
            <div className="bg-jade" style={{ width: '35%' }} />
            <div className="bg-stepup" style={{ width: '20%' }} />
            <div className="flex-1 bg-hold" />
          </div>
          <div className="relative mt-2 h-5 font-mono text-[12px] text-teal">
            <span className="absolute -translate-x-1/2" style={{ left: '35%' }}>A = 0.35</span>
            <span className="absolute -translate-x-1/2" style={{ left: '55%' }}>B = 0.55</span>
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {items.map(({ a, when, body }) => {
            const s = ACTION_STYLE[a]
            return (
              <div key={a} className="rounded-[var(--radius-card)] border border-line bg-surface p-7">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className={`h-3 w-3 shrink-0 rounded-full ${s.dot}`} />
                  <h3 className="font-display text-2xl font-semibold text-ink">{l(s.label)}</h3>
                  <span className="ml-auto text-right font-mono text-[12px] text-teal">{l(when)}</span>
                </div>
                <p className="mt-4 leading-relaxed text-teal">{l(body)}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ───────────── Privacy ───────────── */
export function Privacy() {
  const l = useL()
  const items: [TT, TT][] = [
    [{ en: 'Rhythm, not content', vi: 'Nhịp, không phải nội dung' }, { en: 'The SDK sends touch timing and geometry. No screen recording, no text you type (only when keys go down and up), no pressure readings.', vi: 'SDK chỉ gửi thời điểm và toạ độ chạm. Không quay màn hình, không ghi nội dung ô nhập, không đọc lực nhấn.' }],
    [{ en: 'Consent first', vi: 'Đồng ý trước' }, { en: "Behavioral data is treated as sensitive biometric data under Vietnam's 2025 Personal Data Protection Law, collected only with explicit consent.", vi: 'Dữ liệu hành vi được xem là dữ liệu sinh trắc nhạy cảm theo Luật Bảo vệ dữ liệu cá nhân 2025, chỉ thu khi người dùng đồng ý rõ ràng.' }],
    [{ en: 'Suggests, never locks', vi: 'Đề xuất, không khoá' }, { en: 'Innate recommends allow, ask again or hold. The partner and the person stay in control of the final call.', vi: 'Innate đề xuất cho qua, xác thực thêm hoặc giữ lệnh. Đối tác và người dùng giữ quyền quyết định cuối cùng.' }],
    [{ en: 'AI that shows its work', vi: 'AI có giải trình' }, { en: 'Every score ships with reason codes. Language models write case summaries for analysts; they are never on the decision path.', vi: 'Mỗi điểm số đi kèm mã lý do. Mô hình ngôn ngữ chỉ viết tóm tắt cho chuyên viên, không bao giờ nằm trên đường ra quyết định.' }],
  ]
  return (
    <section id="privacy" className="px-5 py-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] bg-ink px-5 py-14 sm:px-8 md:rounded-[2rem] md:px-14 md:py-20 lg:py-24">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <SectionHead
              dark
              eyebrow={l({ en: '07 · Privacy by design', vi: '07 · Riêng tư từ thiết kế' })}
              title={l({ en: 'We read the rhythm, never the words.', vi: 'Chúng tôi đọc nhịp, không bao giờ đọc chữ.' })}
              lead={l({
                en: 'Security that recognizes people should also respect them. These are product rules, not settings.',
                vi: 'Bảo mật nhận ra con người thì cũng phải tôn trọng con người. Đây là nguyên tắc sản phẩm, không phải tuỳ chọn.',
              })}
            />
            <AppIcon size={88} className="mt-10 hidden lg:block" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map(([t, b]) => (
              <div key={t.en} className="rounded-2xl border border-canvas/10 bg-canvas/[0.03] p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-jade/25">
                  <span className="h-2 w-2 rounded-full bg-mint" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-canvas">{l(t)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-canvas/65">{l(b)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────────── CTA + footer ───────────── */
export function FinalCta() {
  const l = useL()
  return (
    <section className="px-5 pb-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] bg-navy px-5 py-14 text-center sm:px-8 md:rounded-[2rem] md:py-20 lg:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_120%,rgba(99,230,190,0.35),transparent)]" />
        <div className="relative">
          <Eyebrow dark>{l({ en: '08 · Feel the difference', vi: '08 · Cảm nhận sự khác biệt' })}</Eyebrow>
          <h2 className="mx-auto mt-5 max-w-3xl font-display text-[36px] font-semibold leading-[1.08] tracking-tight text-canvas md:text-[52px]">
            {l({ en: 'Security that recognizes your natural rhythm.', vi: 'Bảo mật nhận ra nhịp tự nhiên của bạn.' })}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-canvas/70">
            {l({
              en: 'Enroll in three PIN entries, hand the phone to a friend, and watch Innate tell you apart.',
              vi: 'Đăng ký bằng 3 lần nhập PIN, đưa máy cho một người bạn, và xem Innate phân biệt hai người.',
            })}
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button href="#/demo" variant="light">
              {l({ en: 'Try the demo wallet', vi: 'Tự thử ví demo' })} <Arrow />
            </Button>
            <Button href="#/demo?choose=1" variant="glass">
              {l({ en: 'Watch the 2-minute demo', vi: 'Xem demo 2 phút' })}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Footer({ dark = false }: { dark?: boolean }) {
  const l = useL()
  return (
    <footer className="px-5 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <Logo height={26} dark={dark} />
        {/* the team's own logo files (tools/assets, scaled down): black on light, white on dark, never recoloured */}
        <p className="flex items-center gap-3 text-[13px] text-teal">
          <span>{l({ en: 'Powered by', vi: 'Phát triển bởi' })}</span>
          <img src={`${import.meta.env.BASE_URL}brand/odylytics-on-${dark ? 'dark' : 'light'}.png`} alt="Odylytics" width={106} height={32} className="h-8 w-auto" />
        </p>
      </div>
    </footer>
  )
}
