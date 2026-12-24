// Fictional cast and three stories (remote hijack, stolen phone, owner on a scam call). Every name and company here is invented for the demo.
// The owner, bot and friend steps replay seeded synthetic sessions (synth.ts) with fixed, illustrative decisions (demoSim.ts): no API calls.
type L = { en: string; vi: string }

export type PersonaId = 'vy' | 'ha' | 'bao' | 'lananh' | 'an'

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
    role: { en: 'Scammer', vi: 'Kẻ gian' }, org: { en: 'Fake “police officer” on the phone', vi: '“Cán bộ công an” giả qua điện thoại' },
    does: { en: 'Talks Hà into installing a fake app that asks for Accessibility, then taps her PIN remotely once she has opened her wallet.', vi: 'Dụ Hà cài ứng dụng giả xin quyền Trợ năng, rồi chờ Hà mở ví và bấm PIN của Hà từ xa.' },
  },
  {
    id: 'vy', name: 'Hoàng Bảo Vy', initials: 'BV', tone: 'ice',
    role: { en: 'Mobile engineer', vi: 'Kỹ sư mobile' }, org: WALLET,
    does: { en: 'Adds the Innate SDK to the wallet’s PIN pad and calls the score API at the confirm step.', vi: 'Gắn SDK Innate vào bàn phím PIN của ví và gọi API chấm điểm ở bước xác nhận.' },
  },
  {
    id: 'lananh', name: 'Nguyễn Lan Anh', initials: 'LA', tone: 'navy',
    role: { en: 'Head of risk', vi: 'Trưởng bộ phận rủi ro' }, org: WALLET,
    does: { en: 'Sets the thresholds: one check per suspected cause, and a person decides the hard cases.', vi: 'Đặt ngưỡng: mỗi nguyên nhân một cách kiểm tra, ca khó do con người quyết định.' },
  },
]

export const persona = (id: PersonaId) => PERSONAS.find((p) => p.id === id)!

export type Cue = 'rates' | 'channels' | 'scan' | 'extract' | 'reconcile' | 'focus' | 'duplicate' | 'send' | 'done'
/** what the workspace does on this step */
export type Act = 'sdk' | 'enroll' | 'owner' | 'malware-setup' | 'bot' | 'steal' | 'login' | 'friend' | 'call' | 'coached' | 'policy'
/** the three stories: Android hijacked remotely (malware) / phone stolen (someone who knows the PIN) / the owner pays while a scammer coaches her */
export type StoryCase = 'remote' | 'stolen' | 'coached'

/** who speaks; also lists the cast members the step mentions, so they light up too; id names the step */
export interface StoryStep { id: string; who: PersonaId; also: PersonaId[]; short: L; title: L; body: L; cue: Cue; act: Act; seconds: number }

// Step texts follow the planned VNPT flow (vnpt-ai-hackathon/mvp): one check per suspected cause. Another person: face check (eKYC);
// the owner under pressure: the assistant asks (SmartBot, SmartVoice); a machine: held for staff. All simulated here.
// The live phone app (#/try) still uses the older checks (copy a sentence, emailed code).
const SDK: StoryStep = {
  id: 'sdk', who: 'vy', also: [], cue: 'channels', act: 'sdk', seconds: 8,
  short: { en: 'Add the SDK', vi: 'Gắn SDK' },
  title: { en: 'The wallet adds Innate to its PIN pad', vi: 'Ví gắn Innate vào bàn phím PIN' },
  body: {
    en: 'The wallet looks the same. The SDK only notes when each key is pressed and released and where the finger lands on it, never what is typed. When a transfer is confirmed, the wallet sends these taps to the Innate API.',
    vi: 'Giao diện ví không đổi. SDK chỉ ghi lúc mỗi phím được nhấn, nhả và chỗ ngón tay chạm trên phím, không ghi nội dung gõ. Khi xác nhận chuyển tiền, ví gửi các cú chạm này lên API Innate.',
  },
}
const ENROLL: StoryStep = {
  id: 'enroll', who: 'ha', also: [], cue: 'extract', act: 'enroll', seconds: 8,
  short: { en: 'Set the rhythm', vi: 'Đặt nhịp' },
  title: { en: 'Hà types her PIN 5 times', vi: 'Hà gõ PIN 5 lần để Innate học nhịp' },
  body: {
    en: 'Hà types her PIN 5 times. Innate learns how long she holds each key, the gaps between keys and where she taps. Then the rhythm is locked. Hà also agrees to register a face photo, for when Innate is unsure.',
    vi: 'Hà gõ PIN 5 lần. Innate học thời gian giữ phím, khoảng nghỉ giữa các phím và chỗ Hà hay chạm. Xong thì mẫu nhịp được khoá. Hà cũng đồng ý đăng ký một ảnh khuôn mặt, dùng khi Innate chưa chắc.',
  },
}
const OWNER: StoryStep = {
  id: 'owner', who: 'ha', also: [], cue: 'reconcile', act: 'owner', seconds: 8,
  short: { en: 'Owner pays', vi: 'Chủ ví chuyển' },
  title: { en: 'Hà sends 500,000 ₫ to her mum', vi: 'Hà chuyển 500.000 ₫ cho mẹ' },
  body: {
    en: 'Hà opens the wallet with her face, enters the transfer and types her PIN as always. The wallet checks the PIN, Innate scores the rhythm: it matches the owner, to a known recipient, a usual amount. Result: allow. The money goes at once, with no extra step.',
    vi: 'Hà mở ví bằng khuôn mặt, nhập lệnh chuyển rồi gõ PIN như mọi ngày. Ví kiểm tra PIN, Innate chấm nhịp: khớp chủ ví, người nhận quen, số tiền bình thường. Kết quả: cho phép. Tiền đi ngay, không thêm bước nào.',
  },
}
export const STORIES: Record<StoryCase, { title: L; steps: StoryStep[] }> = {
  remote: {
    title: { en: 'Case 1 · Android hijacked remotely', vi: 'Trường hợp 1 · Android bị chiếm từ xa' },
    steps: [
      SDK, ENROLL, OWNER,
      {
        id: 'officer', who: 'an', also: ['ha'], cue: 'scan', act: 'malware-setup', seconds: 8,
        short: { en: 'Fake call', vi: 'Cuộc gọi giả' },
        title: { en: 'A scammer talks Hà into a fake app', vi: 'Kẻ gian dụ Hà cài ứng dụng giả' },
        body: {
          en: 'An poses as a police officer and sends a link to a fake public-services app. It asks for Accessibility, which lets it read the screen and tap for Hà. From now on the scammer knows her PIN and can type it.',
          vi: 'An giả làm cán bộ công an, gửi link ứng dụng dịch vụ công giả. Ứng dụng xin quyền Trợ năng: đọc màn hình và bấm thay Hà. Từ đây kẻ gian biết PIN và tự bấm được.',
        },
      },
      {
        id: 'bot', who: 'an', also: ['ha'], cue: 'duplicate', act: 'bot', seconds: 9,
        short: { en: 'Malware pays', vi: 'Mã độc chuyển' },
        title: { en: 'Hà opens her wallet; the malware sends 9,000,000 ₫', vi: 'Hà vừa mở ví, mã độc chuyển 9.000.000 ₫' },
        body: {
          en: 'It waits until Hà has logged in with her face, then pastes a stranger’s account and taps the right PIN. The amount stays under 10 million, the level that needs a face scan. But every tap hits the exact centre of the key at a machine-steady beat. Result: hold. A case opens for bank staff, who contact Hà another way, because her phone can no longer be trusted.',
          vi: 'Mã độc chờ Hà quét mặt vào ví, rồi dán số tài khoản lạ và bấm đúng PIN. Số tiền dưới 10 triệu nên không bị đòi quét mặt. Nhưng cú nào cũng rơi đúng tâm phím, nhịp đều như máy. Kết quả: giữ lại. Hồ sơ chuyển tới nhân viên ngân hàng; họ liên hệ Hà qua kênh khác, vì điện thoại này không còn đáng tin.',
        },
      },
      {
        id: 'policy', who: 'lananh', also: ['ha'], cue: 'done', act: 'policy', seconds: 9,
        short: { en: 'Policy', vi: 'Chính sách' },
        title: { en: 'Innate recommends, the wallet decides', vi: 'Innate đề xuất, ví quyết định' },
        body: {
          en: 'Each suspected cause gets its own check. A face scan would not help against malware, so this one goes straight to staff. Innate never locks anything by itself; the risk team sets the thresholds.',
          vi: 'Mỗi nguyên nhân nghi ngờ có cách kiểm tra riêng. Quét mặt không giúp được khi máy bị điều khiển, nên ca này chuyển thẳng cho nhân viên. Innate không tự khoá gì; ngưỡng do bộ phận rủi ro đặt.',
        },
      },
    ],
  },
  stolen: {
    title: { en: 'Case 2 · Phone stolen', vi: 'Trường hợp 2 · Bị trộm điện thoại' },
    steps: [
      SDK, ENROLL, OWNER,
      {
        id: 'steal', who: 'bao', also: ['ha'], cue: 'scan', act: 'steal', seconds: 8,
        short: { en: 'Phone taken', vi: 'Lấy máy' },
        title: { en: 'Bảo picks up Hà’s phone', vi: 'Bảo cầm điện thoại của Hà' },
        body: {
          en: 'Bảo watched Hà type her PIN at lunch. While she is away from her desk he takes her phone. He knows the PIN, so the PIN alone cannot stop him.',
          vi: 'Bảo đã nhìn Hà gõ PIN lúc ăn trưa. Khi Hà rời bàn, Bảo cầm máy. Bảo biết PIN, nên chỉ riêng PIN không chặn được Bảo.',
        },
      },
      {
        id: 'login', who: 'bao', also: ['ha'], cue: 'focus', act: 'login', seconds: 9,
        short: { en: 'Bảo logs in', vi: 'Bảo đăng nhập' },
        title: { en: 'The face scan fails, so Bảo uses the PIN', vi: 'Quét mặt không được, Bảo nhập PIN' },
        body: {
          en: 'The wallet asks for a face and Bảo’s does not match. After a few tries the app falls back to the PIN, and Bảo knows it. Innate scores this entry: a real person, but not Hà’s rhythm. Bảo gets in to look, but cannot send money.',
          vi: 'Ví yêu cầu quét mặt, mặt Bảo không khớp. Sau vài lần, app chuyển sang hỏi PIN, mà Bảo biết PIN. Innate chấm lần nhập này: người thật, nhưng không phải nhịp của Hà. Bảo vào xem được ví nhưng chưa chuyển được tiền.',
        },
      },
      {
        id: 'friend', who: 'bao', also: ['ha'], cue: 'focus', act: 'friend', seconds: 9,
        short: { en: 'Bảo pays', vi: 'Bảo chuyển' },
        title: { en: 'Bảo sends 2,000,000 ₫ to his own account', vi: 'Bảo chuyển 2.000.000 ₫ vào tài khoản của mình' },
        body: {
          en: 'The PIN is right and Bảo is a real person, but the rhythm is not Hà’s: slower keys, taps off to the side. Result: extra check. This scan compares with the photo Hà registered, kept on the server, not with a face saved on the phone. Bảo does not match, so the money stays and staff review it.',
          vi: 'PIN đúng, Bảo cũng là người thật, nhưng nhịp không phải của Hà: bấm chậm hơn, chạm lệch. Kết quả: xác minh thêm. Lần quét này so với ảnh Hà đã đăng ký trên máy chủ, không phải khuôn mặt lưu trong máy. Bảo không khớp nên tiền được giữ lại cho nhân viên xem.',
        },
      },
      {
        id: 'policy', who: 'lananh', also: ['ha'], cue: 'done', act: 'policy', seconds: 9,
        short: { en: 'Policy', vi: 'Chính sách' },
        title: { en: 'Ask before blocking', vi: 'Hỏi thêm trước khi chặn' },
        body: {
          en: 'When the rhythm looks wrong, the wallet asks for a face, it does not block straight away: the rhythm is a risk signal, not a gate. If it really is Hà, one look at the camera lets the money go. The risk team sets the thresholds.',
          vi: 'Khi nhịp có vẻ lạ, ví yêu cầu quét mặt chứ không chặn ngay: nhịp là tín hiệu rủi ro, không phải cổng. Nếu đúng là Hà, chỉ cần nhìn camera là tiền đi. Ngưỡng do bộ phận rủi ro đặt.',
        },
      },
    ],
  },
  coached: {
    title: { en: 'Case 3 · Owner on a scam call', vi: 'Trường hợp 3 · Chủ ví bị gọi lừa' },
    steps: [
      SDK, ENROLL, OWNER,
      {
        id: 'call', who: 'an', also: ['ha'], cue: 'scan', act: 'call', seconds: 8,
        short: { en: 'Scam call', vi: 'Gọi lừa' },
        title: { en: 'A fake officer keeps Hà on the phone', vi: '“Công an” giả giữ máy với Hà' },
        body: {
          en: 'An says Hà’s account is under investigation and must be “checked” with a transfer. He reads out an account number and tells her: if the bank asks, say it is for someone you know.',
          vi: 'An nói tài khoản của Hà đang bị điều tra, phải chuyển tiền để “kiểm tra”. An đọc số tài khoản và dặn: ngân hàng có hỏi thì nói gửi cho người quen.',
        },
      },
      {
        id: 'coached', who: 'ha', also: ['an'], cue: 'focus', act: 'coached', seconds: 9,
        short: { en: 'Hà pays', vi: 'Hà chuyển' },
        title: { en: 'Hà herself sends 9,000,000 ₫', vi: 'Chính Hà chuyển 9.000.000 ₫' },
        body: {
          en: 'Right phone, right PIN, right rhythm: the touch alone sees nothing wrong. But there is a call in progress, a new recipient and a large amount. The assistant asks, and does not stop at “someone I know”.',
          vi: 'Đúng máy, đúng PIN, đúng nhịp: chỉ nhìn cách chạm thì không thấy gì lạ. Nhưng đang có cuộc gọi, người nhận mới, số tiền lớn. Trợ lý hỏi, và không dừng ở câu “gửi cho người quen”.',
        },
      },
      {
        id: 'policy', who: 'lananh', also: ['ha'], cue: 'done', act: 'policy', seconds: 9,
        short: { en: 'Policy', vi: 'Chính sách' },
        title: { en: 'Rules hold the money, not the chatbot', vi: 'Luật giữ tiền, không phải chatbot' },
        body: {
          en: 'The assistant only asks and sorts the answers. Fixed rules decide: two warning signs and the money waits. Hà can ask for a person at any time, and staff call her from the official number.',
          vi: 'Trợ lý chỉ hỏi và xếp loại câu trả lời. Luật cố định quyết định: có hai dấu hiệu đáng ngờ thì tiền được giữ lại. Hà có thể xin gặp nhân viên bất cứ lúc nào, và nhân viên gọi từ số tổng đài chính thức.',
        },
      },
    ],
  },
}

export const stepsOf = (c: StoryCase) => STORIES[c].steps
/** the cast members that appear in a story */
export const castOf = (c: StoryCase) => PERSONAS.filter((p) => stepsOf(c).some((s) => s.who === p.id || s.also.includes(p.id)))
