// Fictional cast and two stories (remote hijack, stolen phone). Every name and company here is invented for the demo.
// The owner, bot and friend steps replay seeded synthetic sessions (synth.ts) with fixed, illustrative decisions (demoSim.ts): no API calls.
type L = { en: string; vi: string }

export type PersonaId = 'vy' | 'ha' | 'bao' | 'khoa' | 'lananh' | 'an'

export interface Persona { id: PersonaId; name: string; initials: string; tone: 'navy' | 'blue' | 'ice'; role: L; org: L; does: L }

const WALLET: L = { en: 'Demo Wallet (fictional)', vi: 'Ví Demo (giả tưởng)' }

export const PERSONAS: Persona[] = [
  {
    id: 'ha', name: 'Trần Thu Hà', initials: 'TH', tone: 'navy',
    role: { en: 'Wallet owner', vi: 'Chủ ví' }, org: { en: 'Office worker, HCMC', vi: 'Nhân viên văn phòng, TP.HCM' },
    does: { en: 'Pays rent and sends money home with her e-wallet. Types her PIN the same way every day without thinking.', vi: 'Trả tiền nhà, gửi tiền về cho mẹ bằng ví điện tử. Ngày nào cũng gõ PIN theo một nhịp mà không để ý.' },
  },
  {
    id: 'bao', name: 'Phạm Quốc Bảo', initials: 'QB', tone: 'blue',
    role: { en: 'Colleague who saw her PIN', vi: 'Đồng nghiệp từng nhìn lén PIN' }, org: { en: 'Same office', vi: 'Cùng văn phòng' },
    does: { en: 'Watched Hà type 159357 at lunch. Picks up her phone while she is away from her desk.', vi: 'Nhìn thấy Hà gõ 159357 lúc ăn trưa. Cầm điện thoại của Hà khi Hà rời bàn.' },
  },
  {
    id: 'an', name: 'Đỗ Gia An', initials: 'GA', tone: 'ice',
    role: { en: 'Scammer running the malware', vi: 'Kẻ gian điều khiển mã độc' }, org: { en: 'Fake “police officer” on the phone', vi: '“Cán bộ công an” giả qua điện thoại' },
    does: { en: 'Talks Hà into installing a fake app that asks for Accessibility, then taps her PIN remotely at 2 a.m.', vi: 'Dụ Hà cài ứng dụng giả xin quyền Trợ năng, rồi bấm PIN của Hà từ xa lúc 2 giờ sáng.' },
  },
  {
    id: 'vy', name: 'Hoàng Bảo Vy', initials: 'BV', tone: 'ice',
    role: { en: 'Mobile engineer', vi: 'Kỹ sư mobile' }, org: WALLET,
    does: { en: 'Adds the Innate SDK to the wallet’s PIN pad and calls the score API at the confirm step.', vi: 'Gắn SDK Innate vào bàn phím PIN của ví và gọi API chấm điểm ở bước xác nhận.' },
  },
  {
    id: 'khoa', name: 'Lê Minh Khoa', initials: 'MK', tone: 'blue',
    role: { en: 'Fraud operations analyst', vi: 'Chuyên viên vận hành chống gian lận' }, org: WALLET,
    does: { en: 'Reviews flagged transfers with their reasons and marks each one fraud or legitimate.', vi: 'Xem các giao dịch bị gắn cờ kèm lý do, đánh dấu gian lận hay hợp lệ.' },
  },
  {
    id: 'lananh', name: 'Nguyễn Lan Anh', initials: 'LA', tone: 'navy',
    role: { en: 'Head of risk', vi: 'Trưởng bộ phận rủi ro' }, org: WALLET,
    does: { en: 'Sets the thresholds: ask before blocking, lock only when the checks fail.', vi: 'Đặt ngưỡng: hỏi thêm trước khi chặn, chỉ khoá khi xác minh thất bại.' },
  },
]

export const persona = (id: PersonaId) => PERSONAS.find((p) => p.id === id)!

export type Cue = 'rates' | 'channels' | 'scan' | 'extract' | 'reconcile' | 'focus' | 'duplicate' | 'send' | 'done'
/** what the workspace does on this step */
export type Act = 'sdk' | 'enroll' | 'owner' | 'malware-setup' | 'bot' | 'steal' | 'friend' | 'ops' | 'policy'
/** the two stories: Android hijacked remotely (malware) / phone stolen (someone who knows the PIN) */
export type StoryCase = 'remote' | 'stolen'

/** who speaks; also lists the cast members the step mentions, so they light up too; id names the step */
export interface StoryStep { id: string; who: PersonaId; also: PersonaId[]; short: L; title: L; body: L; cue: Cue; act: Act; seconds: number }

// Step texts follow the real phone app (#/try): rhythm set-up with 5 PIN entries and a personal sentence, the PIN typed at the
// transfer confirmation, then allow / step-up (type the sentence; 3 wrong locks) / hold (transfers lock, a code goes to the email).
const SDK: StoryStep = {
  id: 'sdk', who: 'vy', also: [], cue: 'channels', act: 'sdk', seconds: 11,
  short: { en: 'Add the SDK', vi: 'Gắn SDK' },
  title: { en: 'The wallet adds Innate to its PIN pad', vi: 'Ví gắn Innate vào bàn phím PIN' },
  body: {
    en: 'The wallet looks the same. The SDK only notes when each key is pressed and released and where the finger lands on it, never what is typed. When a transfer is confirmed, the wallet sends these taps to the Innate API.',
    vi: 'Giao diện ví không đổi. SDK chỉ ghi lúc mỗi phím được nhấn, nhả và chỗ ngón tay chạm trên phím, không ghi nội dung gõ. Khi xác nhận chuyển tiền, ví gửi các cú chạm này lên API Innate.',
  },
}
const ENROLL: StoryStep = {
  id: 'enroll', who: 'ha', also: [], cue: 'extract', act: 'enroll', seconds: 16,
  short: { en: 'Set the rhythm', vi: 'Đặt nhịp' },
  title: { en: 'Hà types her PIN 5 times', vi: 'Hà gõ PIN 5 lần để Innate học nhịp' },
  body: {
    en: 'Like the real app: Hà types her PIN 5 times. Innate learns how long she holds each key, the gaps between keys and where she taps. Then the rhythm is locked, and Hà sets a sentence only she knows, for when Innate is unsure.',
    vi: 'Giống app thật: Hà gõ PIN 5 lần. Innate học thời gian giữ phím, khoảng nghỉ giữa các phím và chỗ Hà hay chạm. Xong thì mẫu nhịp được khoá, và Hà đặt một câu chỉ mình nhớ, dùng khi Innate chưa chắc.',
  },
}
const OWNER: StoryStep = {
  id: 'owner', who: 'ha', also: [], cue: 'reconcile', act: 'owner', seconds: 11,
  short: { en: 'Owner pays', vi: 'Chủ ví chuyển' },
  title: { en: 'Hà sends 500,000 ₫ to her mum', vi: 'Hà chuyển 500.000 ₫ cho mẹ' },
  body: {
    en: 'Hà types her PIN as always. The wallet checks the PIN, Innate scores the rhythm: it matches the owner, to a known recipient, a usual amount. Result: allow. The money goes at once, with no extra step.',
    vi: 'Hà gõ PIN như mọi ngày. Ví kiểm tra PIN, Innate chấm nhịp: khớp chủ ví, người nhận quen, số tiền bình thường. Kết quả: cho phép. Tiền đi ngay, không thêm bước nào.',
  },
}
const OPS_REMOTE: StoryStep = {
  id: 'ops', who: 'khoa', also: ['ha'], cue: 'send', act: 'ops', seconds: 10,
  short: { en: 'Ops review', vi: 'Vận hành' },
  title: { en: 'Khoa reviews the held transfer', vi: 'Khoa xem lệnh bị giữ' },
  body: {
    en: 'The held transfer shows up on the ops dashboard with its reasons in plain words. Khoa checks with Hà and marks it as fraud; the label helps train the next model.',
    vi: 'Lệnh bị giữ hiện trên bảng vận hành kèm lý do dễ đọc. Khoa gọi xác nhận với Hà và đánh dấu gian lận; nhãn này giúp huấn luyện mô hình sau.',
  },
}
const OPS_STOLEN: StoryStep = {
  ...OPS_REMOTE,
  title: { en: 'Khoa reviews the flagged transfer', vi: 'Khoa xem giao dịch bị gắn cờ' },
  body: {
    en: 'The flagged transfer shows up on the ops dashboard with its reasons. Khoa checks with Hà that she did not send it and marks it as fraud; the label helps train the next model.',
    vi: 'Giao dịch bị gắn cờ hiện trên bảng vận hành kèm lý do. Khoa hỏi Hà xác nhận cô không chuyển khoản này rồi đánh dấu gian lận; nhãn này giúp huấn luyện mô hình sau.',
  },
}

export const STORIES: Record<StoryCase, { title: L; steps: StoryStep[] }> = {
  remote: {
    title: { en: 'Case 1 · Android hijacked remotely', vi: 'Trường hợp 1 · Android bị chiếm từ xa' },
    steps: [
      SDK, ENROLL, OWNER,
      {
        id: 'officer', who: 'an', also: ['ha'], cue: 'scan', act: 'malware-setup', seconds: 11,
        short: { en: 'Fake call', vi: 'Cuộc gọi giả' },
        title: { en: 'A scammer talks Hà into a fake app', vi: 'Kẻ gian dụ Hà cài ứng dụng giả' },
        body: {
          en: 'An poses as a police officer and sends a link to a fake public-services app. It asks for Accessibility, which lets it read the screen and tap for Hà. From now on the scammer knows her PIN and can type it.',
          vi: 'An giả làm cán bộ công an, gửi link ứng dụng dịch vụ công giả. Ứng dụng xin quyền Trợ năng: đọc màn hình và bấm thay Hà. Từ đây kẻ gian biết PIN và tự bấm được.',
        },
      },
      {
        id: 'bot', who: 'an', also: ['ha'], cue: 'duplicate', act: 'bot', seconds: 13,
        short: { en: 'Malware pays', vi: 'Mã độc chuyển' },
        title: { en: '2 a.m.: the malware sends 20,000,000 ₫', vi: '2 giờ sáng: mã độc chuyển 20.000.000 ₫' },
        body: {
          en: 'The malware pastes a stranger’s account and taps the right PIN. But every tap hits the exact centre of the key at a machine-steady beat. Result: hold. The wallet locks transfers and emails Hà an unlock code.',
          vi: 'Mã độc dán thẳng số tài khoản lạ và bấm đúng PIN. Nhưng cú nào cũng rơi đúng tâm phím, nhịp đều như máy. Kết quả: giữ lại. Ví khoá chuyển tiền và gửi mã mở khoá về email của Hà.',
        },
      },
      OPS_REMOTE,
      {
        id: 'policy', who: 'lananh', also: ['ha'], cue: 'done', act: 'policy', seconds: 12,
        short: { en: 'Policy', vi: 'Chính sách' },
        title: { en: 'Innate recommends, the wallet decides', vi: 'Innate đề xuất, ví quyết định' },
        body: {
          en: 'Three outcomes, one rule each. The lock and the emailed code are the wallet’s policy; Innate never locks anything by itself, and the risk team sets the thresholds.',
          vi: 'Ba kết quả, mỗi kết quả một cách xử lý. Khoá và mã gửi email là chính sách của ví; Innate không tự khoá gì, ngưỡng do bộ phận rủi ro đặt.',
        },
      },
    ],
  },
  stolen: {
    title: { en: 'Case 2 · Phone stolen', vi: 'Trường hợp 2 · Bị trộm điện thoại' },
    steps: [
      SDK, ENROLL, OWNER,
      {
        id: 'steal', who: 'bao', also: ['ha'], cue: 'scan', act: 'steal', seconds: 11,
        short: { en: 'Phone taken', vi: 'Lấy máy' },
        title: { en: 'Bảo picks up Hà’s phone', vi: 'Bảo cầm điện thoại của Hà' },
        body: {
          en: 'Bảo watched Hà type her PIN at lunch. While she is away from her desk he takes her phone. He knows the PIN, so the PIN alone cannot stop him.',
          vi: 'Bảo đã nhìn Hà gõ PIN lúc ăn trưa. Khi Hà rời bàn, Bảo cầm máy. Bảo biết PIN, nên chỉ riêng PIN không chặn được Bảo.',
        },
      },
      {
        id: 'friend', who: 'bao', also: ['ha'], cue: 'focus', act: 'friend', seconds: 13,
        short: { en: 'Bảo pays', vi: 'Bảo chuyển' },
        title: { en: 'Bảo sends 2,000,000 ₫ to his own account', vi: 'Bảo chuyển 2.000.000 ₫ vào tài khoản của mình' },
        body: {
          en: 'The PIN is right and Bảo is a real person, but the rhythm is not Hà’s: slower keys, taps off to the side. Result: extra check. The app asks for Hà’s sentence; Bảo does not know it, and 3 wrong tries lock transfers.',
          vi: 'PIN đúng, Bảo cũng là người thật, nhưng nhịp không phải của Hà: bấm chậm hơn, chạm lệch. Kết quả: xác minh thêm. App hỏi câu của Hà; Bảo không biết, sai 3 lần thì ví khoá chuyển tiền.',
        },
      },
      OPS_STOLEN,
      {
        id: 'policy', who: 'lananh', also: ['ha'], cue: 'done', act: 'policy', seconds: 12,
        short: { en: 'Policy', vi: 'Chính sách' },
        title: { en: 'Ask before blocking', vi: 'Hỏi thêm trước khi chặn' },
        body: {
          en: 'A real person who is not the owner is asked for the sentence, not blocked straight away: the rhythm is a risk signal, not a gate. The risk team sets the thresholds.',
          vi: 'Người thật nhưng không phải chủ thì được hỏi câu xác minh, không bị chặn ngay: nhịp là tín hiệu rủi ro, không phải cổng. Ngưỡng do bộ phận rủi ro đặt.',
        },
      },
    ],
  },
}

export const stepsOf = (c: StoryCase) => STORIES[c].steps
/** the cast members that appear in a story */
export const castOf = (c: StoryCase) => PERSONAS.filter((p) => stepsOf(c).some((s) => s.who === p.id || s.also.includes(p.id)))
