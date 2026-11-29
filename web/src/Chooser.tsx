import { useContext, useEffect } from 'react'
import { LangContext } from './i18n'
import { AppIcon, Wordmark } from './landing/ui'
import './collect.css'

// Phone entry (#/start): what a phone sees on the bare site address. Two ways in: read about Innate (the landing page a laptop gets)
// or join the data collection (#/collect: sign in / create an account). Light style of the collection app; no API calls.
export default function Chooser() {
  const { lang, setLang } = useContext(LangContext)
  const tx = (en: string, vi: string) => (lang === 'en' ? en : vi)
  useEffect(() => {
    const html = document.documentElement
    html.dataset.page = 'collect' // same light page style as #/collect
    return () => { delete html.dataset.page }
  }, [])
  return (
    <div className="cl cl-page cl-choose">
      <header className="cl-bar">
        {/* the logo is the home button: it opens the About Innate page (the landing) */}
        <a className="cl-brand" href="#/" aria-label={tx('About Innate', 'Về Innate')}><AppIcon size={30} /><Wordmark height={18} /></a>
        <span className="cl-lang" role="group" aria-label={tx('Language', 'Ngôn ngữ')}>
          {(['vi', 'en'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={lang === k} onClick={() => setLang(k)}>{k.toUpperCase()}</button>
          ))}
        </span>
      </header>
      <h1>{tx('Welcome to Innate', 'Chào mừng đến với Innate')}</h1>
      <p className="cl-sub">{tx('Your touch habits are hard to steal. What would you like to do?', 'Thói quen chạm của bạn rất khó bị đánh cắp. Bạn muốn làm gì?')}</p>
      <a className="cl-choice" href="#/">
        <b>{tx('Explore Innate and the demo', 'Tìm hiểu Innate và xem demo')}</b>
        <span>{tx('Read how it works and try the demo wallet.', 'Đọc cách hoạt động và thử ví demo.')}</span>
      </a>
      <a className="cl-choice primary" href="#/collect">
        <b>{tx('Join the data collection', 'Tham gia thu dữ liệu')}</b>
        <span>{tx('Sign in or create an account, then set up your PIN rhythm.', 'Đăng nhập hoặc tạo tài khoản, rồi thiết lập nhịp PIN.')}</span>
      </a>
    </div>
  )
}
