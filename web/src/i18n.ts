import { createContext, useContext } from 'react'

export type Lang = 'en' | 'vi'

export const dict = {
  navHow: { en: 'How it works', vi: 'Cách hoạt động' },
  navDemo: { en: 'Open demo', vi: 'Mở demo' },
  navOps: { en: 'Ops dashboard', vi: 'Bảng vận hành' },
  slogan: { en: 'Passwords can be stolen. Habits can’t.', vi: 'Mã PIN có thể bị lộ. Thói quen thì không.' },
  heroTitle: { en: 'The right PIN isn’t always you. Innate knows.', vi: 'PIN đúng chưa chắc là bạn. Innate biết.' },
  introDemo: { en: 'Watch the 2-minute demo', vi: 'Xem demo 2 phút' },
  poweredBy: { en: 'Powered by', vi: 'Phát triển bởi' },
  ctaStory: { en: 'Play the story', vi: 'Xem tình huống' },
  ctaTry: { en: 'Try it on the demo wallet', vi: 'Tự thử trên ví demo' },
  simulated: { en: 'Simulated', vi: 'Giả lập' },
  live: { en: 'Live API', vi: 'API thật' },
  fictional: { en: 'Fictional cast', vi: 'Nhân vật giả tưởng' },
  avatarCredit: { en: 'People and companies are fictional. Illustrations: Open Peeps by Pablo Stanley (CC0).', vi: 'Nhân vật và công ty là giả tưởng. Minh họa: Open Peeps của Pablo Stanley (CC0).' },

  act_allow: { en: 'Allow', vi: 'Cho qua' },
  act_step_up: { en: 'Step-up check', vi: 'Xác thực thêm' },
  act_hold: { en: 'Hold', vi: 'Giữ lệnh' },
  humanScore: { en: 'Human', vi: 'Người thật' },
  ownerMatch: { en: 'Owner match', vi: 'Khớp chủ' },
  riskScore: { en: 'Risk', vi: 'Rủi ro' },
  reasons: { en: 'Reasons', vi: 'Lý do' },

  chooseTitle: { en: 'How would you like to see Innate?', vi: 'Bạn muốn xem Innate theo cách nào?' },
  choiceRemote: { en: 'Case 1 · Android hijacked remotely', vi: 'Trường hợp 1 · Android bị chiếm từ xa' },
  choiceRemoteSub: { en: 'Malware taps the PIN at 2 a.m. · about 80 seconds, with sound · static walkthrough', vi: 'Mã độc bấm PIN lúc 2 giờ sáng · khoảng 80 giây, có âm thanh · minh hoạ tĩnh' },
  choiceStolen: { en: 'Case 2 · Phone stolen', vi: 'Trường hợp 2 · Bị trộm điện thoại' },
  choiceStolenSub: { en: 'Someone who saw the PIN picks up the phone · about 80 seconds, with sound · static walkthrough', vi: 'Người từng thấy PIN cầm điện thoại · khoảng 80 giây, có âm thanh · minh hoạ tĩnh' },
  choiceTry: { en: 'Try the demo wallet yourself', vi: 'Tự thử ví demo' },
  choiceTrySub: { en: 'Enroll your rhythm, then hand the phone to a friend', vi: 'Đăng ký nhịp của bạn, rồi đưa máy cho người khác thử' },

  storyLabel: { en: 'Story player', vi: 'Trình phát tình huống' },
  exit: { en: 'Exit story', vi: 'Thoát tình huống' },
  soundOn: { en: 'Sound on', vi: 'Bật âm thanh' },
  soundOff: { en: 'Sound off', vi: 'Tắt âm thanh' },
  back: { en: 'Back', vi: 'Lùi' },
  next: { en: 'Next', vi: 'Tiếp' },
  play: { en: 'Play', vi: 'Phát' },
  pause: { en: 'Pause', vi: 'Tạm dừng' },
  replay: { en: 'Replay', vi: 'Xem lại' },
  startRemoteSub: { en: 'The owner and remote-control malware type the same PIN, but only one of them has fingers. The decisions in the story are illustrative; the live scoring runs on the phone app.', vi: 'Chủ ví và mã độc điều khiển từ xa nhập cùng một PIN, nhưng chỉ một bên có ngón tay thật. Quyết định trong tình huống là ví dụ minh hoạ; chấm điểm thật chạy trên app điện thoại.' },
  startStolenSub: { en: 'The owner and a colleague who saw her PIN type the same PIN, and the wallet cannot tell by the PIN alone. The decisions in the story are illustrative; the live scoring runs on the phone app.', vi: 'Chủ ví và đồng nghiệp từng nhìn lén PIN nhập cùng một mã PIN, chỉ dựa vào PIN thì ví không phân biệt được. Quyết định trong tình huống là ví dụ minh hoạ; chấm điểm thật chạy trên app điện thoại.' },
  playSound: { en: 'Play with sound', vi: 'Phát có âm thanh' },
  playMuted: { en: 'Play muted', vi: 'Phát không tiếng' },
  exploreSelf: { en: 'Try it myself', vi: 'Tự thử' },
} as const

export type Key = keyof typeof dict

export const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'vi', setLang: () => {} })

export function useT() {
  const { lang } = useContext(LangContext)
  const t = (k: Key) => dict[k][lang]
  const money = (n: number) => (lang === 'en' ? `${n.toLocaleString('en-US')} ₫` : `${n.toLocaleString('vi-VN')} đ`)
  const plain = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN')
  const pct = (x: number | null | undefined) => (x == null ? '—' : `${Math.round(x * 100)}%`)
  return { t, money, plain, pct, lang }
}
