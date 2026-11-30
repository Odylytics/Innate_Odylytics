import { useContext, useEffect } from 'react'
import { LangContext } from './i18n'
import { AppIcon, Wordmark } from './landing/ui'
import './try.css'

// Start (#/start): what a phone sees on the bare site address. Two ways in: the Overview (#/, the page a laptop gets) and its demo,
// or Try it (#/try, "Test our product": sign in / create an account). Same light style as Try it; no API calls.
export default function Chooser() {
  const { lang, setLang } = useContext(LangContext)
  const tx = (en: string, vi: string) => (lang === 'en' ? en : vi)
  useEffect(() => {
    const html = document.documentElement
    html.dataset.page = 'try' // same light page style as Try it (#/try)
    return () => { delete html.dataset.page }
  }, [])
  return (
    <div className="try try-page try-choose">
      <header className="try-bar">
        {/* the logo is the home button: it opens the About Innate page (the landing) */}
        <a className="try-brand" href="#/" aria-label={tx('Overview', 'Tổng quan')}><AppIcon size={30} /><Wordmark height={18} /></a>
        <span className="try-lang" role="group" aria-label={tx('Language', 'Ngôn ngữ')}>
          {(['vi', 'en'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={lang === k} onClick={() => setLang(k)}>{k.toUpperCase()}</button>
          ))}
        </span>
      </header>
      <h1>{tx('Welcome to Innate', 'Chào mừng đến với Innate')}</h1>
      <p className="try-sub">{tx('Your touch habits are hard to steal. What would you like to do?', 'Thói quen chạm của bạn rất khó bị đánh cắp. Bạn muốn làm gì?')}</p>
      <a className="try-choice" href="#/">
        <b>{tx('Overview and demo', 'Tổng quan và demo')}</b>
        <span>{tx('Read how it works and try the demo wallet.', 'Đọc cách hoạt động và thử ví demo.')}</span>
      </a>
      <a className="try-choice primary" href="#/try">
        <b>{tx('Test our product', 'Dùng thử sản phẩm')}</b>
        <span>{tx('Sign in or create an account, then set up your PIN rhythm.', 'Đăng nhập hoặc tạo tài khoản, rồi thiết lập nhịp PIN.')}</span>
      </a>
    </div>
  )
}
