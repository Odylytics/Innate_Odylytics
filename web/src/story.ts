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
    does: { en: 'Talks Hà into installing a fake app that asks for Accessibility, then sends money remotely once she has opened her wallet.', vi: 'Dụ Hà cài ứng dụng giả xin quyền Trợ năng, rồi chờ Hà mở ví và chuyển tiền từ xa.' },
  },
  {
    id: 'vy', name: 'Hoàng Bảo Vy', initials: 'BV', tone: 'ice',
    role: { en: 'Mobile engineer', vi: 'Kỹ sư mobile' }, org: WALLET,
    does: { en: 'Adds the Innate SDK to the wallet’s PIN pad and calls the score API at sign-in.', vi: 'Gắn SDK Innate vào bàn phím PIN của ví và gọi API chấm điểm lúc đăng nhập.' },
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

// Step texts follow docs/product/flow.md: Innate scores the PIN once, at sign-in after three failed face scans (the door), and the score stays
// with the session until a transfer (the vault), where the app's context joins it. One check per suspected cause. All simulated here.
// The live phone app (#/try) still scores every transfer (copy a sentence, emailed code).
const SDK: StoryStep = {
  id: 'sdk', who: 'vy', also: [], cue: 'channels', act: 'sdk', seconds: 8,
  short: { en: 'Add the SDK', vi: 'Gắn SDK' },
  title: { en: 'The wallet adds Innate to its PIN pad', vi: 'Ví gắn Innate vào bàn phím PIN' },
  body: {
    en: 'The wallet looks the same. The SDK only notes when each key is pressed and released and where the finger lands on it, never what is typed. At sign-in the wallet sends these taps to the Innate API.',
    vi: 'Giao diện ví không đổi. SDK chỉ ghi lúc mỗi phím được nhấn, nhả và chỗ ngón tay chạm trên phím, không ghi nội dung gõ. Lúc đăng nhập, ví gửi các cú chạm này lên API Innate.',
  },
}
const ENROLL: StoryStep = {
  id: 'enroll', who: 'ha', also: [], cue: 'extract', act: 'enroll', seconds: 8,
  short: { en: 'Set the rhythm', vi: 'Đặt nhịp' },
  title: { en: 'Hà types her PIN 5 times', vi: 'Hà gõ PIN 5 lần để Innate học nhịp' },
  body: {
    en: 'Hà types her PIN 5 times. Innate learns how long she holds each key, the gaps between keys and where she taps. Then the rhythm is locked. She also picks three questions of her own, answers them and agrees to register a face photo, for when Innate is unsure.',
    vi: 'Hà gõ PIN 5 lần. Innate học thời gian giữ phím, khoảng nghỉ giữa các phím và chỗ Hà hay chạm. Xong thì mẫu nhịp được khoá. Hà cũng chọn ba câu hỏi riêng, trả lời, và đồng ý đăng ký một ảnh khuôn mặt, dùng khi Innate chưa chắc.',
  },
}
const OWNER: StoryStep = {
  id: 'owner', who: 'ha', also: [], cue: 'reconcile', act: 'owner', seconds: 10,
  short: { en: 'Owner', vi: 'Chủ ví' },
  title: { en: 'Hà signs in and sends her mum 500,000 ₫', vi: 'Hà đăng nhập rồi chuyển 500.000 ₫ cho mẹ' },
  body: {
    en: 'Hà is wearing a mask, so the face scan fails three times and the app asks for her PIN. Innate scores that entry: her rhythm. She is in, and the score stays with the session. Sending money asks for no PIN: a known recipient, a usual amount, so the wallet’s own OTP is enough.',
    vi: 'Hà đeo khẩu trang nên quét mặt ba lần không được, app hỏi PIN. Innate chấm lần nhập này: đúng nhịp của Hà. Hà vào ví, điểm đi theo phiên. Lúc chuyển tiền không hỏi PIN nữa: người nhận quen, số tiền thường ngày, chỉ cần mã OTP sẵn có của ví.',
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
          en: 'An poses as a police officer and sends a link to a fake public-services app. It asks for Accessibility, which lets it read the screen and tap for Hà. From now on the scammer can use her wallet as soon as she opens it.',
          vi: 'An giả làm cán bộ công an, gửi link ứng dụng dịch vụ công giả. Ứng dụng xin quyền Trợ năng: đọc màn hình và bấm thay Hà. Từ đây, hễ Hà mở ví là kẻ gian thao tác được.',
        },
      },
      {
        id: 'bot', who: 'an', also: ['ha'], cue: 'duplicate', act: 'bot', seconds: 9,
        short: { en: 'Malware pays', vi: 'Mã độc chuyển' },
        title: { en: 'Hà opens her wallet; the malware sends 9,000,000 ₫', vi: 'Hà vừa mở ví, mã độc chuyển 9.000.000 ₫' },
        body: {
          en: 'It waits until Hà has signed in with her face, then fills in a stranger’s account. The amount stays under 10 million, the level that needs a face scan. There is no PIN to score here, so touch says nothing. The wallet app does: it reports remote control. Result: hold. Staff contact Hà another way, because her phone can no longer be trusted.',
          vi: 'Mã độc chờ Hà quét mặt vào ví rồi tự điền số tài khoản lạ. Số tiền dưới 10 triệu nên không bị đòi quét mặt. Ở đây không có lần nhập PIN nào để chấm, nên cách chạm không nói lên điều gì. Ứng dụng ví thì có: nó báo máy đang bị điều khiển từ xa. Kết quả: giữ lại. Nhân viên liên hệ Hà qua kênh khác, vì điện thoại này không còn đáng tin.',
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
          en: 'Bảo watched Hà type her PIN at lunch. While she is away from her desk he takes her phone. He knows the PIN, so checking the PIN alone cannot stop him.',
          vi: 'Bảo đã nhìn Hà gõ PIN lúc ăn trưa. Khi Hà rời bàn, Bảo cầm máy. Bảo biết PIN, nên chỉ riêng PIN không chặn được Bảo.',
        },
      },
      {
        id: 'login', who: 'bao', also: ['ha'], cue: 'focus', act: 'login', seconds: 9,
        short: { en: 'Bảo signs in', vi: 'Bảo đăng nhập' },
        title: { en: 'The face scan fails, so Bảo uses the PIN', vi: 'Quét mặt không được, Bảo nhập PIN' },
        body: {
          en: 'Bảo’s face does not match. After three tries the app asks for the PIN, and Bảo knows it. Innate scores the entry: a real person, but not Hà’s rhythm. So the assistant asks a question Hà chose. Bảo guesses wrong and types differently, so he meets a member of staff.',
          vi: 'Mặt Bảo không khớp. Sau ba lần, app hỏi PIN, mà Bảo biết PIN. Innate chấm lần nhập này: người thật, nhưng không phải nhịp của Hà. Trợ lý hỏi một câu Hà đã tự chọn. Bảo đoán sai, nhịp gõ cũng khác, nên phải gặp nhân viên.',
        },
      },
      {
        id: 'friend', who: 'bao', also: ['ha'], cue: 'focus', act: 'friend', seconds: 9,
        short: { en: 'If he got in', vi: 'Nếu vào được' },
        title: { en: 'Suppose Bảo knew the answer and typed much like Hà', vi: 'Giả sử Bảo biết đáp án, gõ đủ giống và vào được ví' },
        body: {
          en: 'No check is perfect, so this can happen. The session then carries a mark: once suspected. Sending 2,000,000 ₫ to his own new account asks for a face, compared with the photo Hà registered on the server, not with a face saved on the phone. Bảo does not match, so the money stays.',
          vi: 'Không bước kiểm tra nào hoàn hảo, nên chuyện này có thể xảy ra. Khi đó phiên mang dấu “từng bị nghi”. Bảo chuyển 2.000.000 ₫ vào tài khoản mới của mình thì phải quét mặt, so với ảnh Hà đã đăng ký trên máy chủ, không phải khuôn mặt lưu trong máy. Bảo không khớp nên tiền được giữ lại.',
        },
      },
      {
        id: 'policy', who: 'lananh', also: ['ha'], cue: 'done', act: 'policy', seconds: 9,
        short: { en: 'Policy', vi: 'Chính sách' },
        title: { en: 'Ask before blocking', vi: 'Hỏi thêm trước khi chặn' },
        body: {
          en: 'The rhythm is a risk signal, not a gate. If it really is Hà with a sore hand, answering her own question lets her in, and one look at the camera lets the money go. A person is always there for the rest. The risk team sets the thresholds.',
          vi: 'Nhịp là tín hiệu rủi ro, không phải cổng. Nếu đúng là Hà nhưng đang đau tay, trả lời câu mình đã chọn là vào được, nhìn camera một lần là tiền đi. Còn lại luôn có nhân viên. Ngưỡng do bộ phận rủi ro đặt.',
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
          en: 'Right phone, right face: it really is Hà, and touch would see nothing wrong. But there is a call in progress, a new recipient and a large amount. The assistant asks, and does not stop at “someone I know”.',
          vi: 'Đúng máy, đúng mặt: đúng là Hà, và cách chạm cũng không cho thấy gì lạ. Nhưng đang có cuộc gọi, người nhận mới, số tiền lớn. Trợ lý hỏi, và không dừng ở câu “gửi cho người quen”.',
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
