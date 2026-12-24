// Editable Innate deck (PPTX). Run: NODE_PATH=<dir with pptxgenjs> node tools/momo/build_pptx.js <out.pptx> <team> <web url>
// Needs: npm --prefix tools i pptxgenjs. Fonts: Sora (headings) + Manrope (body) per the Innate Brand Identity Kit; install them to edit with the intended look.
const fs = require('fs')
const path = require('path')
const pptxgen = require('pptxgenjs')
const { applyTheme } = require('./lib/apply_theme.js')
const A = path.join(__dirname, '../assets') + '/'
const S = A + 'shots/'
const OUT = process.argv[2] || 'Innate-slides.pptx'
const URL = (process.argv[4] || 'https://innate.odylytics.com').replace(/^https?:\/\//, '').replace(/\/$/, '')

const INK = '071A1C', TEAL = '0F4F4C', JADE = '11B88F', MINT = '63E6BE', MIST = 'CFF7EE', CLOUD = 'F5FBF9', STONE = 'DDE8E5', CORAL = 'FF7A6B', AMBER = 'F5B941'
const MUTED = '52666A', MUTED_D = 'A9BDBD'
const H = 'Sora', B = 'Manrope'
const THEME = {
  name: 'Innate', headFontFace: H, bodyFontFace: B,
  colors: { dk1: INK, lt1: 'FFFFFF', dk2: TEAL, lt2: CLOUD, accent1: JADE, accent2: MINT, accent3: TEAL, accent4: AMBER, accent5: CORAL, accent6: MIST, hlink: TEAL, folHlink: MUTED },
}

const pres = new pptxgen()
pres.layout = 'LAYOUT_WIDE' // 13.33 x 7.5 in
pres.theme = { headFontFace: H, bodyFontFace: B }
pres.title = 'Innate: silent human verification for wallet transfers'
pres.author = 'Odylytics'
pres.company = 'Odylytics'

const footer = (dark) => [{ image: { path: A + (dark ? 'lockup-dark.png' : 'lockup-ink.png'), x: 0.75, y: 6.8, w: 1.34, h: 1.34 / 4.1508 } }]
for (const [name, dark] of [['LIGHT', false], ['DARK', true]]) {
  pres.defineSlideMaster({
    title: name, background: { color: dark ? INK : 'FFFFFF' },
    objects: [
      ...footer(dark),
      { placeholder: { options: { name: 'title', type: 'title', x: 0.75, y: 0.78, w: 11.8, h: 1.0, fontFace: H, fontSize: 28, bold: true, color: dark ? 'FFFFFF' : INK, valign: 'top', align: 'left', margin: 0, fit: 'shrink' }, text: '' } },
    ],
    slideNumber: { x: 11.6, y: 6.81, w: 0.98, h: 0.3, fontFace: B, fontSize: 11, color: dark ? MUTED_D : MUTED, align: 'right' },
  })
}
pres.defineSlideMaster({ title: 'COVER', background: { path: A + 'bg-dark-gesture.png' }, objects: [] })
pres.defineSlideMaster({ title: 'DARKBG', background: { path: A + 'bg-dark-gesture.png' }, objects: [...footer(true), { placeholder: { options: { name: 'title', type: 'title', x: 0.75, y: 0.78, w: 11.8, h: 1.0, fontFace: H, fontSize: 28, bold: true, color: 'FFFFFF', valign: 'top', align: 'left', margin: 0, fit: 'shrink' }, text: '' } }], slideNumber: { x: 11.6, y: 6.81, w: 0.98, h: 0.3, fontFace: B, fontSize: 11, color: MUTED_D, align: 'right' } })
pres.defineSlideMaster({ title: 'DARKCLOSE', background: { path: A + 'bg-dark-gesture.png' }, objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.75, y: 0.78, w: 11.8, h: 1.0, fontFace: H, fontSize: 28, bold: true, color: 'FFFFFF', valign: 'top', align: 'left', margin: 0, fit: 'shrink' }, text: '' } }], slideNumber: { x: 11.6, y: 6.81, w: 0.98, h: 0.3, fontFace: B, fontSize: 11, color: MUTED_D, align: 'right' } })

const fixq = (t) => typeof t === 'string' ? t.replace(/'/g, '\u2019') : Array.isArray(t) ? t.map((r) => (typeof r.text === 'string' ? Object.assign({}, r, { text: r.text.replace(/'/g, '\u2019') }) : r)) : t
const BOXES = []
const T = (s, text, o) => (BOXES.push({ n: pres.slides.indexOf(s) + 1, text: Array.isArray(text) ? text.map((r) => r.text).join('') : text, runs: Array.isArray(text) ? text.map((r) => ({ t: r.text, s: r.options && r.options.fontSize, b: r.options && r.options.bold, f: r.options && r.options.fontFace })) : null, o: Object.assign({ fontSize: 14, fontFace: B }, o, { fontFace: (o && o.fontFace) || B }), bold: Array.isArray(text) ? text.map((r) => r.options && r.options.bold) : null }), s.addText(fixq(text), Object.assign({ isTextBox: true, fontFace: B, fontSize: 14, color: INK, margin: 0, valign: 'top' }, o)))
const arrow = (s, x, y, color = JADE) => s.addShape(pres.shapes.RIGHT_ARROW, { x, y, w: 0.3, h: 0.2, fill: { color }, line: { color, width: 0 } })
const link = (s, x1, x2, y, color = JADE, pad = 0.14) => s.addShape(pres.shapes.LINE, { x: x1 + pad, y, w: x2 - x1 - 2 * pad, h: 0, line: { color, width: 1.5, endArrowType: 'triangle' } })
const hair = (s, x, y, w, color = STONE) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color, width: 0.75 } })
const vhair = (s, x, y, h, color = STONE) => s.addShape(pres.shapes.LINE, { x, y, w: 0, h, line: { color, width: 0.75 } })
const dl = (s, x, y, h, color, d, text, o) => { dot(s, x, y + h / 2 - d / 2, color, d); T(s, text, Object.assign({ x: x + d + 0.13, y, h, valign: 'middle' }, o)) } // dot centred on its label line
const dot = (s, x, y, color, d = 0.14) => s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color }, line: { color, width: 0 } })
const head = (s, i, label, dark) => {
  T(s, [{ text: String(i).padStart(2, '0') + '   ', options: { bold: true, color: dark ? MINT : JADE } }, { text: label.toUpperCase(), options: { bold: true, color: dark ? MINT : TEAL } }], { x: 0.75, y: 0.42, w: 6, h: 0.26, fontFace: H, fontSize: 11, charSpacing: 2 })
  for (let k = 1; k <= 8; k++) { const c = k === i ? (dark ? MINT : JADE) : (dark ? '2C4547' : STONE); s.addShape(pres.shapes.OVAL, { x: 12.58 - (8 - k) * 0.2 - 0.1, y: 0.47, w: 0.1, h: 0.1, fill: { color: c }, line: { color: c, width: 0 } }) }
}
const src = (s, text, dark) => T(s, 'Sources: ' + text, { x: 2.45, y: 6.7, w: 9.15, h: 0.5, fontSize: 8.5, italic: true, color: dark ? MUTED_D : MUTED, valign: 'middle' })
const card = (s, x, y, w, h, color = 'F1F9F6') => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color }, line: { color, width: 0 } })
const cap = (s, text, x, y, w, dark) => T(s, text.toUpperCase(), { x, y, w, h: 0.25, fontSize: 11, bold: true, charSpacing: 2, color: dark ? MINT : TEAL })

// ---- 1 Cover
{
  const s = pres.addSlide({ masterName: 'COVER' })
  s.addImage({ path: A + 'lockup-dark.png', x: 0.75, y: 0.6, w: 2.1, h: 2.1 / 4.1508, altText: 'innate' })
  s.addShape(pres.shapes.RECTANGLE, { x: 3.12, y: 0.62, w: 0.012, h: 0.4, fill: { color: '3A5557' }, line: { color: '3A5557', width: 0 } })
  T(s, 'Powered by', { x: 3.3, y: 0.62, w: 1.2, h: 0.4, fontSize: 13, color: MUTED_D, valign: 'middle' })
  s.addImage({ path: A + 'odylytics-on-dark.png', x: 4.45, y: 0.6, w: 1.4, h: 1.4 * 549 / 1813, altText: 'Odylytics' })
  cap(s, 'MoMo Tech Contest 2026  ·  Cybersecurity + Anti-fraud', 0.75, 2.2, 8, true)
  T(s, 'Silent human verification for every transfer', { x: 0.75, y: 2.6, w: 8.6, h: 2.0, fontFace: H, fontSize: 44, bold: true, color: 'FFFFFF', lineSpacingMultiple: 0.98 })
  T(s, 'Innate learns how you tap your PIN, and spots bots and impostors before the money moves.', { x: 0.75, y: 4.4, w: 6.9, h: 1.2, fontSize: 16, color: MUTED_D, lineSpacingMultiple: 1.15 })
  T(s, 'Your behavior is your signature', { x: 0.75, y: 5.95, w: 7, h: 0.4, fontFace: H, fontSize: 20, bold: true, color: MINT })
  T(s, [{ text: 'Members:  ', options: { bold: true, color: MINT } }, { text: 'Quan M. Nguyen (1)  ·  Quan M. Nguyen (2)  ·  Nghia T. Tran' }], { x: 0.75, y: 6.83, w: 8.5, h: 0.3, fontSize: 12.5, color: 'FFFFFF' })
  // partner logos, white on the dark cover, bottom right, centred on the team line
  const CY = 6.98
  s.addImage({ path: A + 'hcmut.png', x: 9.75, y: CY - 0.12, w: 0.24 * 5.3892, h: 0.24, altText: 'HCMUT' })
  s.addShape(pres.shapes.RECTANGLE, { x: 11.21, y: CY - 0.25, w: 0.01, h: 0.5, fill: { color: '3A5557' }, line: { color: '3A5557', width: 0 } })
  s.addImage({ path: A + 'uts.png', x: 11.4, y: CY - 0.557 * 0.5, w: 0.5 * 2.3622, h: 0.5, altText: 'UTS' })
  s.addNotes('[0:15] Chúng em là Odylytics. Innate trả lời một câu hỏi lúc chuyển tiền: ai đang chạm vào màn hình. → Trước hết, vì sao câu hỏi này đáng tiền.')
}

// ---- 2 Problem: red numbers first, then the picture of the attack, then the two ways in
{
  const RED = 'D92D20'
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 1, 'Problem')
  s.addText("A PIN can be stolen. Then the money leaves", { placeholder: 'title' })
  // 1) the scale, in red
  const NW = 3.74, NG = (11.83 - 3 * NW) / 2
  ;[['8 trillion+', 'VND lost to online scams in Vietnam in 2025'], ['34%', 'of Vietnamese smartphone users hit by a malware incident in 2025, up from 23%'], ['160 billion+', 'VND taken from hundreds of people by one ring using a fake VNeID app that took over phones']].forEach(([n, d], i) => {
    const x = 0.75 + i * (NW + NG)
    T(s, n, { x, y: 1.5, w: NW, h: 0.7, fontFace: H, fontSize: 40, bold: true, color: RED, valign: 'middle' })
    T(s, d, { x, y: 2.2, w: NW - 0.1, h: 0.5, fontSize: 11.5, color: MUTED })
  })
  // 2) what it looks like
  s.addImage({ path: A + 'fraud-phones.png', x: 0.75, y: 3.0, w: 3.5, h: 2.7, altText: 'Illustration: a fake Security Update app asks for full control of the phone; then the transfer screen shows remote control active while the PIN keys are tapped by themselves' })
  T(s, 'Fake app (illustration)', { x: 0.75, y: 5.72, w: 1.7, h: 0.4, fontSize: 9.5, color: MUTED, align: 'center' })
  T(s, 'Transfer taps itself', { x: 2.55, y: 5.72, w: 1.7, h: 0.4, fontSize: 9.5, color: MUTED, align: 'center' })
  // 3) the two ways in
  const SX = 6.65, SW = 1.2, SG = 0.25
  const lane = (y, tag, name, note, steps) => {
    T(s, tag, { x: 4.6, y, w: 0.4, h: 0.5, fontFace: H, fontSize: 26, bold: true, color: JADE })
    T(s, [{ text: name + '\n', options: { bold: true, fontFace: H, fontSize: 12 } }, { text: note, options: { fontSize: 10, color: MUTED } }], { x: 5.0, y: y + 0.03, w: 1.55, h: 1.1 })
    steps.forEach((t, i) => {
      const x = SX + i * (SW + SG)
      card(s, x, y, SW, 1.1)
      T(s, t, { x: x + 0.12, y, w: SW - 0.24, h: 1.1, fontSize: 11.5, valign: 'middle' })
      if (i < 2) link(s, x + SW, x + SW + SG, y + 0.55, JADE, 0.03)
    })
    link(s, SX + 3 * SW + 2 * SG, SX + 3 * (SW + SG), y + 0.55, JADE, 0.03)
  }
  lane(3.05, 'A', 'Remote-control\nmalware', 'Abuses the Android\nAccessibility permission', ['Fake APK gets screen control', 'Reads the screen and the OTP', 'Taps the transfer itself'])
  lane(4.5, 'B', 'Someone who\nknows the PIN', 'A relative, a colleague,\na thief', ['Sees or guesses the PIN', 'Holds the unlocked phone', 'Confirms the transfer'])
  card(s, 11.0, 3.05, 1.58, 2.55, INK)
  T(s, "TODAY'S CHECKS", { x: 11.12, y: 3.17, w: 1.45, h: 0.22, fontSize: 8.5, bold: true, charSpacing: 1.5, color: MINT })
  ;['App not tampered', 'Device is trusted', 'PIN is correct', 'OTP was entered'].forEach((t, i) => dl(s, 11.12, 3.52 + i * 0.37, 0.3, JADE, 0.1, t, { w: 1.36, fontSize: 10, color: 'FFFFFF' }))
  hair(s, 11.12, 5.05, 1.34, '2C4547')
  dl(s, 11.12, 5.13, 0.3, CORAL, 0.12, 'Money leaves', { w: 1.36, fontFace: H, fontSize: 11, bold: true, color: 'FFFFFF' })
  card(s, 0.75, 6.1, 11.83, 0.52, MIST)
  T(s, [{ text: 'Circular 77 makes apps check the device. PIN and OTP check the code. ', options: { fontSize: 13 } }, { text: 'Who is touching the screen?', options: { fontSize: 18, color: 'D92D20' } }], { x: 0.95, y: 6.1, w: 11.43, h: 0.52, fontFace: H, bold: true, color: INK, valign: 'middle', align: 'center' })
  src(s, 'VnEconomy, “Cyberattack damage far exceeds traditional crime losses”, 23 Mar 2026; VietNamNet, 17 Nov 2026 (nTrust, National Cybersecurity Assoc.) and 16 Sep 2025 (Cao Bang police case); State Bank of Vietnam, Circular 77/2025/TT-NHNN.')
  s.addNotes('[1:10] Ba con số: hơn 8 nghìn tỷ mất vì lừa đảo trực tuyến (mọi loại, kể cả nạn nhân tự chuyển, loại đó Innate không chặn được); 34% người dùng smartphone dính mã độc; một đường dây VNeID giả lấy hơn 160 tỷ. Hai lối vào: mã độc tự bấm, hoặc người biết PIN. Cả hai đều qua được mọi kiểm tra hiện nay. → Vậy còn gì phân biệt được họ với chủ máy?')
}

// ---- 3 The insight: same code, different hands
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 2, 'The insight')
  s.addText('The PIN is the same. The hands are not', { placeholder: 'title' })
  const hold = { A: [48.0, 57.0, 59.0, 57.0, 53.0, 49.0], B: [83.0, 88.0, 81.0, 74.0, 51.0, 69.0] }, gap = { A: [202.0, 209.0, 174.0, 166.0, 208.0], B: [232.0, 273.0, 205.0, 253.0, 194.0] }
  const common = { barDir: 'col', chartColors: [TEAL, JADE], showLegend: false, showTitle: false, showValue: false, catAxisLabelFontFace: B, catAxisLabelFontSize: 12, catAxisLabelColor: INK, catAxisLineShow: false, valAxisLabelFontFace: B, valAxisLabelFontSize: 10, valAxisLabelColor: MUTED, valAxisLineShow: false, valGridLine: { color: 'EEF4F2', size: 0.5 }, catGridLine: { style: 'none' }, barGapWidthPct: 40, valAxisMinVal: 0 }
  T(s, 'Two real people typing 147258', { x: 0.75, y: 1.55, w: 4.6, h: 0.32, fontFace: H, fontSize: 15, bold: true })
  ;[[TEAL, 'Person A', 5.55], [JADE, 'Person B', 6.8]].forEach(([c, t, x]) => dl(s, x, 1.59, 0.25, c, 0.13, t, { w: 1.0, fontSize: 11, color: MUTED }))
  T(s, 'How long each key is held (ms)', { x: 0.75, y: 2.15, w: 3.6, h: 0.25, fontSize: 12, bold: true, color: TEAL })
  s.addChart(pres.charts.BAR, [{ name: 'Person A', labels: ['1', '4', '7', '2', '5', '8'], values: hold.A }, { name: 'Person B', labels: ['1', '4', '7', '2', '5', '8'], values: hold.B }], Object.assign({}, common, { x: 0.65, y: 2.45, w: 3.75, h: 3.15, valAxisMaxVal: 100, valAxisMajorUnit: 25 }))
  T(s, 'Time between two keys (ms)', { x: 4.6, y: 2.15, w: 3.4, h: 0.25, fontSize: 12, bold: true, color: TEAL })
  s.addChart(pres.charts.BAR, [{ name: 'Person A', labels: ['1-4', '4-7', '7-2', '2-5', '5-8'], values: gap.A }, { name: 'Person B', labels: ['1-4', '4-7', '7-2', '2-5', '5-8'], values: gap.B }], Object.assign({}, common, { x: 4.5, y: 2.45, w: 3.6, h: 3.15, valAxisMaxVal: 300, valAxisMajorUnit: 100 }))
  const RX = 8.4, RW = 4.18
  card(s, RX, 1.5, RW, 1.75)
  cap(s, 'Same: what you know', RX + 0.25, 1.68, RW - 0.5)
  ;['1', '4', '7', '2', '5', '8'].forEach((d, i) => { const x = RX + 0.25 + i * 0.62; card(s, x, 2.03, 0.52, 0.52, 'FFFFFF'); T(s, d, { x, y: 2.03, w: 0.52, h: 0.52, fontFace: H, fontSize: 18, bold: true, align: 'center', valign: 'middle' }) })
  T(s, 'Can be watched, guessed or stolen.', { x: RX + 0.25, y: 2.75, w: RW - 0.5, h: 0.28, fontSize: 12.5, color: 'D92D20', bold: true })
  card(s, RX, 3.4, RW, 2.2, INK)
  cap(s, 'Different: how you tap it', RX + 0.25, 3.58, RW - 0.5, true)
  ;[['57 | 88', 'ms holding key 4'], ['166 | 253', 'ms from key 2 to key 5']].forEach(([n, d], i) => {
    const y = 3.92 + i * 0.72
    T(s, n, { x: RX + 0.25, y, w: 2.0, h: 0.55, fontFace: H, fontSize: 24, bold: true, color: MINT, valign: 'middle' })
    T(s, d, { x: RX + 2.35, y, w: RW - 2.5, h: 0.55, fontSize: 12, color: 'FFFFFF', valign: 'middle' })
  })
  T(s, 'Person A | Person B', { x: RX + 0.25, y: 5.3, w: RW - 0.5, h: 0.22, fontSize: 9.5, color: MUTED_D })
  card(s, 0.75, 5.85, 11.83, 0.68, MIST)
  T(s, [{ text: 'Innate keeps the PIN check and adds the ' }, { text: 'how', options: { color: '0B8A6B' } }, { text: '. Nothing new to type or learn.' }], { x: 0.75, y: 5.85, w: 11.83, h: 0.68, fontFace: H, fontSize: 18, bold: true, align: 'center', valign: 'middle' })
  src(s, 'J. Yao, D. Wang, “StrokePIN: Enhancing PIN authentication with keystroke dynamics for mobile devices”, IEEE TDSC, 2026 (two participants shown); N. Zheng et al., “You are how you touch”, IEEE ICNP, 2014.')
  s.addNotes('[0:50] Hai người thật cùng gõ 147258: giữ phím 4 là 57 so với 88 mili giây, từ phím 2 sang 5 là 166 so với 253. Mã thì sao chép được, cách gõ khó hơn nhiều. Chúng em giữ nguyên bước PIN, chỉ đọc thêm cách gõ. Nếu hỏi vì sao gộp một điểm số: bốn cổng chặn, mỗi cổng đúng 95%, sẽ chặn oan gần 1 trên 5 chủ máy. → Đó là Innate.')
}

// ---- 4 The product: the silent layer picture, two questions with their models, three answers, the QR
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 3, 'The product')
  s.addText('Innate checks how a PIN is typed, not just which PIN', { placeholder: 'title' })
  T(s, 'A risk-scoring service for e-wallets. It works behind the PIN pad and tells the wallet: allow, ask again, or hold.', { x: 0.75, y: 1.33, w: 11.83, h: 0.3, fontSize: 15, color: MUTED })
  // exploded stack drawn by tools/assets/arch-stack.py; label anchors come from arch-labels.json (inches inside the image)
  const L = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets', 'arch-labels.json'), 'utf8'))
  const K = 7.35 / L.size[0], OX = 0.75 - 0.12 * K, OY = 2.17 - 0.75 * K
  const X = (v) => OX + v * K, Y = (v) => OY + v * K
  s.addImage({ path: A + 'arch-stack.png', x: OX, y: OY, w: L.size[0] * K, h: L.size[1] * K, altText: 'Exploded view: touch screen on top, the Innate layer as a glass screen in the middle, the wallet app and money transfer below; three charts of biometric data feed the Innate layer' })
  cap(s, 'Biometric data', 0.75, 1.85, 2.4)
  ;['Hold time on each key', 'Gap between taps', 'Where it lands'].forEach((t, i) => T(s, t, { x: X(0.12), y: Y(L.cards[i][1] + L.card_wh[1] + 0.04), w: L.card_wh[0] * K + 0.3, h: 0.25, fontSize: 10.5, color: MUTED }))
  ;[['touch', 'Touch screen', 'PIN taps and swipes', false], ['innate', 'Innate', 'Scores each transfer', true], ['wallet', 'Wallet app', 'PIN, OTP, face, device', false], ['core', 'Money transfer', 'The wallet\'s core', false]].forEach(([k, h, d, hi]) => {
    const [ax, ay] = L.layers[k]
    s.addShape(pres.shapes.LINE, { x: X(ax) + 0.06, y: Y(ay), w: 0.3, h: 0, line: { color: hi ? JADE : 'B4C4C3', width: 1 } })
    T(s, [{ text: h + '\n', options: { fontFace: H, bold: true, fontSize: 13, color: hi ? JADE : INK } }, { text: d, options: { fontSize: 10.5, color: MUTED } }], { x: X(ax) + 0.42, y: Y(ay) - 0.25, w: 1.6, h: 0.55 })
  })
  L.lens.forEach(([lx, ly], i) => T(s, String(i + 1), { x: X(lx) - 0.2, y: Y(ly) - 0.14, w: 0.4, h: 0.28, fontFace: H, fontSize: 13, bold: true, color: INK, align: 'center', valign: 'middle' }))
  ;[[JADE, 'allow', 'Owner sees nothing'], [AMBER, 'step_up', 'Face or a sentence'], [CORAL, 'hold', 'Paused for review']].forEach(([c, h, d], i) => {
    const x = 0.75 + i * 2.5
    card(s, x, 5.95, 2.35, 0.67)
    dot(s, x + 0.18, 6.1, c, 0.16)
    T(s, h, { x: x + 0.45, y: 6.03, w: 1.8, h: 0.3, fontFace: H, fontSize: 13, bold: true, valign: 'middle' })
    T(s, d, { x: x + 0.45, y: 6.33, w: 1.8, h: 0.24, fontSize: 11, color: MUTED })
  })
  const RX = 8.4, RW = 4.18
  ;[['touch', 'Human or machine?', 'Stops scripts and malware taps', 'Rules + our LightGBM model'], ['scan-face', 'Owner or impostor?', 'Stops someone who only knows the PIN', 'Your rhythm + our LightGBM model'], ['clock', 'Live or replayed?', 'Stops a recording played back', 'Compared with your past sessions']].forEach(([ic, h, d, m], i) => {
    const y = 1.85 + i * 0.99
    card(s, RX, y, RW, 0.93)
    card(s, RX + 0.14, y + 0.14, 0.46, 0.46, INK)
    s.addImage({ path: A + 'icons/' + ic + '.png', x: RX + 0.23, y: y + 0.23, w: 0.28, h: 0.28, altText: h })
    T(s, String(i + 1), { x: RX + 0.14, y: y + 0.65, w: 0.46, h: 0.24, fontFace: H, fontSize: 12, bold: true, color: JADE, align: 'center' })
    T(s, h, { x: RX + 0.74, y: y + 0.06, w: RW - 0.86, h: 0.3, fontFace: H, fontSize: 14.5, bold: true })
    T(s, d, { x: RX + 0.74, y: y + 0.38, w: RW - 0.86, h: 0.25, fontSize: 11.5 })
    T(s, m, { x: RX + 0.74, y: y + 0.65, w: RW - 0.86, h: 0.24, fontSize: 10.5, bold: true, color: TEAL })
  })
  s.addImage({ path: A + 'qr-innate-round.png', x: RX, y: 4.86, w: 1.76, h: 1.76, altText: 'QR code for innate.odylytics.com', hyperlink: { url: 'https://' + URL } })
  T(s, 'Try it live.\nTry to break it.', { x: RX + 2.0, y: 5.25, w: RW - 2.0, h: 0.65, fontFace: H, fontSize: 14, bold: true })
  T(s, URL, { x: RX + 2.0, y: 6.02, w: RW - 2.0, h: 0.28, fontSize: 11.5, bold: true, color: TEAL, hyperlink: { url: 'https://' + URL } })
  src(s, 'Yao & Wang, StrokePIN, IEEE TDSC 2026; K. Killourhy, R. Maxion, “Comparing anomaly-detection algorithms for keystroke dynamics”, DSN 2009; A. Acien et al., “BeCAPTCHA”, Eng. Appl. of AI, 2021; H. Khan et al., ACM MobiSys, 2018.')
  s.addNotes('[0:50] Innate là dịch vụ chấm điểm rủi ro đứng sau bàn phím PIN. Ba câu hỏi: người hay máy (luật + LightGBM), chủ hay người lạ (nhịp của bạn + LightGBM), thật hay phát lại. Hai model do nhóm tự huấn luyện trên dữ liệu PIN công khai và bot tự viết. → Xem nó chạy.')
}

// ---- 5 Live demo: one PIN, three attempts, three answers (screens from the static demo wallet)
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 4, 'Live demo')
  s.addText('One PIN, three attempts, three answers', { placeholder: 'title' })
  T(s, 'Mockups of our phone app. On stage the score is live.', { x: 0.75, y: 1.33, w: 11.8, h: 0.28, fontSize: 12, color: MUTED })
  const round = (x, y, w, h, color, r) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: r, fill: { color }, line: { color, width: 0 } })
  const W = 3.797, G = 0.22, PW = 2.3, PY = 2.4, PH = 4.2
  // [who, what they do, answer, colour, soft tint, screen title (as in web/src/Try.tsx), icon, why]
  ;[['The owner', 'Pays someone they know', 'allow', JADE, 'DDF6EE', 'Sent', '✓', 'Nothing pops up.\nThe money goes.'],
    ['A bot', 'Malware taps the PIN itself', 'hold', CORAL, 'FFE7E4', 'Transfer on hold', '‖', 'Timing too regular.\nTaps hit key centers.'],
    ['A teammate', 'Knows the PIN, types it by hand', 'step_up', AMBER, 'FDF1D8', 'Extra check needed', '!', 'PIN rhythm differs.\nCopy one sentence.']].forEach(([who, does, act, c, tint, title, icon, why], i) => {
    const x = 0.75 + i * (W + G), mid = x + W / 2, px = mid - PW / 2
    T(s, [{ text: String(i + 1) + '  ', options: { color: JADE } }, { text: who }], { x, y: 1.74, w: W, h: 0.3, fontFace: H, fontSize: 16, bold: true, align: 'center' })
    T(s, does, { x, y: 2.05, w: W, h: 0.24, fontSize: 11.5, color: MUTED, align: 'center' })
    dot(s, mid - 1.65, 2.85, tint, 3.3)
    round(px, PY, PW, PH, INK, 0.3)
    round(px + 0.08, PY + 0.08, PW - 0.16, PH - 0.16, 'FFFFFF', 0.23)
    round(mid - 0.36, PY + 0.17, 0.72, 0.2, INK, 0.1)
    T(s, '9:41', { x: px + 0.26, y: PY + 0.18, w: 0.5, h: 0.2, fontSize: 9, bold: true, valign: 'middle' })
    T(s, '500,000 VND', { x: px, y: PY + 0.6, w: PW, h: 0.3, fontFace: H, fontSize: 15, bold: true, align: 'center' })
    dot(s, mid - 0.48, PY + 1.1, c, 0.96)
    T(s, icon, { x: mid - 0.48, y: PY + 1.1, w: 0.96, h: 0.96, fontFace: 'Arial', fontSize: 34, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' })
    T(s, title, { x: px, y: PY + 2.24, w: PW, h: 0.3, fontFace: H, fontSize: 13.5, bold: true, align: 'center' })
    T(s, why, { x: px + 0.14, y: PY + 2.65, w: PW - 0.28, h: 0.5, fontSize: 11, color: MUTED, align: 'center' })
    round(px + 0.3, PY + 3.42, PW - 0.6, 0.52, c, 0.12)
    T(s, act, { x: px + 0.3, y: PY + 3.42, w: PW - 0.6, h: 0.52, fontFace: H, fontSize: 17, bold: true, align: 'center', valign: 'middle' })
  })
  s.addNotes('[1:30] DEMO trên điện thoại thật, trang Try it. Thứ tự: (1) chủ chuyển cho người quen, thường allow; (2) bấm giả lập bot, mong đợi hold, không khoá gì; (3) đồng đội biết PIN gõ tay, thường step_up, để cuối vì nếu ra hold sẽ khoá tài khoản. Nói rõ: bot demo là loại dễ (gõ đều, bấm đúng tâm phím). Nếu mạng lỗi, giải thích bằng ba màn hình trên slide (đây là mockup, không phải kết quả đo). → Demo là một lần; đây là đo trên 97 người.')
}

// ---- 5 Evidence: one big number, the owner, and learning over time
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 5, 'Evidence')
  s.addText('Measured on 97 real people', { placeholder: 'title' })
  T(s, 'Public phone dataset. Each person judged by models that never saw them. Known recipients, impostor on another phone, scripted bots written by us.', { x: 0.75, y: 1.33, w: 11.83, h: 0.28, fontSize: 12, color: MUTED })
  const Y0 = 1.8, CH = 4.75
  card(s, 0.75, Y0, 3.75, CH, INK)
  cap(s, 'Someone who knows your PIN', 1.0, Y0 + 0.25, 3.3, true)
  T(s, '27', { x: 1.0, y: Y0 + 0.6, w: 3.3, h: 1.4, fontFace: H, fontSize: 100, bold: true, color: MINT, valign: 'middle' })
  T(s, 'of 100 get in unchecked.', { x: 1.0, y: Y0 + 2.08, w: 3.25, h: 0.35, fontFace: H, fontSize: 15, bold: true, color: 'FFFFFF' })
  T(s, 'With a PIN alone, all 100 do.', { x: 1.0, y: Y0 + 2.52, w: 3.25, h: 0.28, fontSize: 12.5, color: MUTED_D })
  cap(s, 'Simple bots', 1.0, Y0 + 3.4, 3.3, true)
  T(s, 'Every even-rhythm script and near copy of a session was held.', { x: 1.0, y: Y0 + 3.76, w: 3.25, h: 0.7, fontSize: 14, bold: true, color: CORAL })
  {
    const x = 4.65, W = 3.45
    card(s, x, Y0, W, CH)
    T(s, 'The real owner', { x: x + 0.22, y: Y0 + 0.2, w: W - 0.44, h: 0.3, fontFace: H, fontSize: 14, bold: true })
    T(s, '1,164 transfers, shown as 100', { x: x + 0.22, y: Y0 + 0.54, w: W - 0.44, h: 0.25, fontSize: 10.5, color: MUTED })
    const d = 0.21, pitch = 0.275, gx = x + (W - (9 * pitch + d)) / 2, gy = Y0 + 0.98
    for (let k = 0; k < 100; k++) dot(s, gx + (k % 10) * pitch, gy + Math.floor(k / 10) * pitch, k < 89 ? JADE : k < 99 ? AMBER : CORAL, d)
    T(s, '89 of 100 notice nothing', { x: x + 0.22, y: Y0 + 3.92, w: W - 0.44, h: 0.3, fontFace: H, fontSize: 14, bold: true, align: 'center' })
    T(s, '10 are asked once more, 1 is held.', { x: x + 0.22, y: Y0 + 4.28, w: W - 0.44, h: 0.25, fontSize: 11, color: MUTED, align: 'center' })
  }
  {
    const x = 8.25, W = 4.33
    card(s, x, Y0, W, CH)
    T(s, 'It learns you over time', { x: x + 0.22, y: Y0 + 0.2, w: W - 0.44, h: 0.3, fontFace: H, fontSize: 14, bold: true })
    T(s, 'Owner recognized, by entries learned. Keyboard data.', { x: x + 0.22, y: Y0 + 0.54, w: W - 0.44, h: 0.25, fontSize: 10.5, color: MUTED })
    s.addChart(pres.charts.BAR, [{ name: 'Owner recognized', labels: ['3', '5', '10', '25', '50', '100'], values: [38, 44, 59, 76, 84, 92] }], { x: x + 0.1, y: Y0 + 0.85, w: W - 0.2, h: 2.65, barDir: 'col', chartColors: [TEAL, TEAL, TEAL, TEAL, TEAL, JADE], showLegend: false, showTitle: false, showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0"%"', dataLabelFontFace: B, dataLabelFontSize: 11, dataLabelColor: INK, catAxisLabelFontFace: B, catAxisLabelFontSize: 11, catAxisLineShow: false, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, barGapWidthPct: 45, valAxisMinVal: 0, valAxisMaxVal: 110 })
    T(s, '10 entries + 20 transfers: 59% to 80%', { x: x + 0.22, y: Y0 + 3.65, w: W - 0.44, h: 0.28, fontFace: H, fontSize: 12.5, bold: true, color: TEAL })
    T(s, 'Phone data so far covers 2 to 4 entries: 87 to 90% of owners pass.', { x: x + 0.22, y: Y0 + 4.05, w: W - 0.44, h: 0.5, fontSize: 11, color: MUTED })
  }
  src(s, 'J. Yao, D. Wang, StrokePIN dataset, IEEE TDSC 2026; K. Killourhy, R. Maxion, keystroke benchmark, DSN 2009; M. Georgiev et al., “FETA: Fair evaluation of touch-based authentication”, arXiv:2201.10606.')
  s.addNotes('[1:20] Người biết PIN: 27 trên 100 vẫn lọt, so với 100 khi chỉ có PIN. Chủ máy: 89 trên 100 không thấy gì, 10 bị hỏi thêm, 1 bị giữ. Đường tăng theo số lần nhập là dữ liệu bàn phím máy tính; trên điện thoại mới đo được 2 đến 4 lần. Con số có thể đẹp hơn thực tế vì người giả dùng máy khác. → Đưa vào ví thì làm thế nào?')
}

// ---- 6 For the wallet: plug in, roll out, what it takes to run
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 6, 'For the wallet')
  s.addText('Plug in behind the PIN pad. Switch on in three steps', { placeholder: 'title' })
  cap(s, 'How it plugs in', 0.75, 1.45, 4)
  // 1) the wallet's own PIN screen
  card(s, 0.75, 1.82, 1.6, 2.55, INK)
  card(s, 0.81, 1.88, 1.48, 2.43, 'FFFFFF')
  T(s, 'Send 500,000 VND', { x: 0.81, y: 1.98, w: 1.48, h: 0.22, fontSize: 9, bold: true, align: 'center' })
  for (let i = 0; i < 6; i++) dot(s, 1.12 + i * 0.16, 2.3, i < 3 ? INK : 'CBD8D6', 0.08)
  ;['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].forEach((k, i) => {
    if (!k) return
    const x = 0.93 + (i % 3) * 0.43, y = 2.53 + Math.floor(i / 3) * 0.43, hit = ['1', '4', '7'].includes(k)
    card(s, x, y, 0.37, 0.36, hit ? JADE : 'F1F9F6')
    T(s, k, { x, y, w: 0.37, h: 0.36, fontSize: 11, bold: true, align: 'center', valign: 'middle', color: hit ? 'FFFFFF' : INK })
  })
  T(s, 'PIN screen (web today)', { x: 0.55, y: 4.45, w: 2.0, h: 0.22, fontSize: 10.5, bold: true, align: 'center' })
  // 2) two calls
  const call = (y, n, path, what) => {
    T(s, n + '  ' + what, { x: 2.5, y: y - 0.34, w: 1.85, h: 0.22, fontSize: 10.5, bold: true, align: 'center' })
    link(s, 2.4, 4.45, y, JADE, 0.05)
    T(s, path, { x: 2.4, y: y + 0.08, w: 2.05, h: 0.2, fontFace: 'Courier New', fontSize: 9, color: MUTED, align: 'center' })
  }
  call(2.55, '1', 'POST /v1/sessions', 'Send tap timings')
  call(3.55, '2', 'POST …/{id}/score', 'Ask for the score')
  // 3) Innate
  card(s, 4.5, 1.82, 1.65, 2.55, TEAL)
  T(s, 'Innate API', { x: 4.5, y: 1.98, w: 1.65, h: 0.3, fontFace: H, fontSize: 14, bold: true, color: 'FFFFFF', align: 'center' })
  ;['Human?', 'Owner?', 'Replay?'].forEach((t, i) => {
    card(s, 4.68, 2.42 + i * 0.44, 1.29, 0.34, INK)
    T(s, t, { x: 4.68, y: 2.42 + i * 0.44, w: 1.29, h: 0.34, fontSize: 11, bold: true, color: MINT, align: 'center', valign: 'middle' })
  })
  T(s, 'open source', { x: 4.5, y: 3.88, w: 1.65, h: 0.22, fontSize: 9.5, color: MIST, align: 'center' })
  T(s, 'Hosted by you', { x: 4.4, y: 4.45, w: 1.85, h: 0.22, fontSize: 10.5, bold: true, align: 'center' })
  // 4) the answer, mapped to the wallet's own flows
  ;[['allow', 'Transfer goes on', JADE], ['step_up', 'Face check first', AMBER], ['hold', 'Paused for review', CORAL]].forEach(([a, d, c], i) => {
    const y = 1.82 + i * 0.89
    link(s, 6.15, 6.72, y + 0.385, c, 0.05)
    card(s, 6.72, y, 1.78, 0.77)
    dot(s, 6.86, y + 0.17, c, 0.14)
    T(s, a, { x: 7.07, y: y + 0.11, w: 1.38, h: 0.26, fontFace: H, fontSize: 12.5, bold: true })
    T(s, d, { x: 7.07, y: y + 0.42, w: 1.4, h: 0.24, fontSize: 10.5, color: MUTED })
  })
  T(s, 'Your rules act', { x: 6.72, y: 4.45, w: 1.78, h: 0.22, fontSize: 10.5, bold: true, align: 'center' })
  cap(s, 'Proposed rollout', 0.75, 4.88, 4)
  const BW = 2.38, BG = 0.305
  ;[['1  Shadow', 'Score only. Nothing shows.', 'Next: owner checks are rare enough.', MIST], ['2  Step-up', 'Turn on step_up.', 'Next: fraud labels confirm the catches.', '8FE9CF'], ['3  Hold', 'Turn on hold.', 'Then: monitor and retrain.', JADE]].forEach(([h, d, g, c], i) => {
    const x = 0.75 + i * (BW + BG), y = 5.22
    card(s, x, y, BW, 1.38, c)
    T(s, h, { x: x + 0.16, y: y + 0.13, w: BW - 0.32, h: 0.3, fontFace: H, fontSize: 14, bold: true })
    T(s, d, { x: x + 0.16, y: y + 0.5, w: BW - 0.3, h: 0.25, fontSize: 11, bold: true })
    T(s, g, { x: x + 0.16, y: y + 0.86, w: BW - 0.32, h: 0.42, fontSize: 10, color: INK })
    if (i < 2) link(s, x + BW, x + BW + BG, y + 0.69, JADE, 0.04)
  })
  const GX = 8.75, GW = 3.83
  card(s, GX, 1.45, GW, 5.15, INK)
  cap(s, 'What it takes to run', GX + 0.25, 1.65, GW - 0.5, true)
  T(s, '~1.6', { x: GX + 0.25, y: 2.0, w: GW - 0.5, h: 0.85, fontFace: H, fontSize: 52, bold: true, color: MINT, valign: 'middle' })
  T(s, 'CPU-hours per 1 million transfers, timed on a development machine. No GPU; models under 0.4 MB.', { x: GX + 0.25, y: 2.9, w: GW - 0.5, h: 0.75, fontSize: 13, color: 'FFFFFF' })
  cap(s, 'Before going live', GX + 0.25, 4.0, GW - 0.5, true)
  ;[['Consent', 'Biometric data is sensitive under Vietnam\'s data protection law.'], ['Retrain', 'Our models come from non-commercial public data: use the wallet\'s own.'], ['Load test', 'Prove it on production hardware and database.']].forEach(([h, d], i) => {
    const y = [4.36, 5.12, 5.88][i]
    T(s, h, { x: GX + 0.25, y, w: GW - 0.5, h: 0.24, fontFace: H, fontSize: 12.5, bold: true, color: 'FFFFFF' })
    T(s, d, { x: GX + 0.25, y: y + 0.26, w: GW - 0.5, h: 0.45, fontSize: 11, color: MUTED_D })
  })
  src(s, 'National Assembly of Vietnam, Law on Personal Data Protection No. 91/2025/QH15, in force 1 Jan 2026; M. Wiefling et al., “Pump up password security!”, ACM TOPS, 2022 (risk-based step-up at scale).')
  s.addNotes('[1:10] Đi theo hình từ trái sang: màn hình PIN của ví ghi thời gian và vị trí chạm (hôm nay là bản web, native SDK là bước tiếp), máy chủ ví gọi hai API, Innate trả allow / step_up / hold kèm lý do, ví tự quyết theo luật của mình. Ba bước: chạy ngầm, hỏi thêm khi nghi ngờ, rồi mới giữ giao dịch. Tính toán khoảng 1,6 giờ CPU cho 1 triệu giao dịch (đo trên máy phát triển, chưa tính mạng và database thật). Trước khi chạy thật: xin đồng ý, huấn luyện lại trên dữ liệu của ví, đo tải. Chúng em không báo giá vì không biết lượng giao dịch của ví. → Ví đã có nhiều lớp, sao cần thêm?')
}

// ---- 7 Why Innate: it adds to the checks, it does not replace them
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 7, 'Why Innate')
  s.addText('Not a replacement. It makes the PIN you have stronger', { placeholder: 'title' })
  card(s, 0.75, 1.5, 5.85, 5.1)
  cap(s, 'What each layer covers, as we see it', 1.0, 1.7, 5)
  const CX = [3.75, 4.45, 5.15, 5.95]
  ;['PIN/OTP', 'Face', 'Device', 'Innate'].forEach((t, i) => {
    if (i === 3) card(s, CX[i] - 0.38, 2.05, 0.76, 3.55, MIST)
    T(s, t, { x: CX[i] - 0.38, y: 2.12, w: 0.76, h: 0.45, fontSize: 10.5, bold: true, color: i === 3 ? TEAL : INK, align: 'center', valign: 'middle' })
  })
  // Harvey balls: 2 = covers, 1 = partly or only when asked, 0 = no
  const ball = (cx, cy, v) => {
    const o = { x: cx - 0.17, y: cy - 0.17, w: 0.34, h: 0.34 }
    s.addShape(pres.shapes.OVAL, Object.assign({}, o, { fill: { color: v === 2 ? TEAL : 'FFFFFF' }, line: { color: TEAL, width: 1.25 } }))
    if (v === 1) s.addShape(pres.shapes.PIE, Object.assign({}, o, { fill: { color: TEAL }, line: { color: TEAL, width: 0 }, angleRange: [270, 90] }))
  }
  ;[['Tampered app or rooted phone', [0, 0, 2, 0]], ['Script tapping on a real phone', [0, 1, 1, 1]], ['Someone who learned the PIN', [0, 1, 0, 1]], ['No extra step for the owner', [1, 0, 2, 2]]].forEach(([t, v], r) => {
    const y = 2.98 + r * 0.76
    T(s, t, { x: 1.0, y: y - 0.25, w: 2.25, h: 0.5, fontSize: 12, bold: true, valign: 'middle' })
    v.forEach((n, i) => ball(CX[i], y, n))
  })
  T(s, 'Innate is partial on purpose: one more layer, never the only check.', { x: 1.0, y: 5.68, w: 5.4, h: 0.28, fontSize: 11.5, bold: true, color: TEAL })
  ;[[2, 'covers'], [1, 'partly, or only when asked'], [0, 'no']].forEach(([v, t], i) => {
    const x = [1.17, 2.37, 4.82][i]
    ball(x, 6.28, v)
    T(s, t, { x: x + 0.27, y: 6.14, w: i === 1 ? 2.1 : 0.8, h: 0.28, fontSize: 10.5, color: MUTED, valign: 'middle' })
  })
  const RX = 6.95, RW = 5.63
  cap(s, 'What Innate adds', RX, 1.7, RW)
  ;[['It reads a step people already do', 'The PIN confirmation, which every transfer already goes through.'], ['It starts from a few entries', '3 to 10 PIN entries; population statistics fill the gap.'], ['It speaks in reasons', 'Each decision says why, so ops can act. No LLM decides.'], ['The wallet owns it', 'Open code on the wallet’s servers; touch data never leaves.']].forEach(([h, d], i) => {
    const y = 2.15 + i * 1.1
    card(s, RX, y, 0.62, 0.62, INK)
    T(s, String(i + 1), { x: RX, y, w: 0.62, h: 0.62, fontFace: H, fontSize: 18, bold: true, color: MINT, align: 'center', valign: 'middle' })
    T(s, h, { x: RX + 0.85, y: y + 0.02, w: RW - 0.85, h: 0.3, fontFace: H, fontSize: 15, bold: true })
    T(s, d, { x: RX + 0.85, y: y + 0.38, w: RW - 0.85, h: 0.45, fontSize: 12, color: MUTED })
  })
  src(s, 'State Bank of Vietnam, Circular 77/2025/TT-NHNN amending Circular 50/2024; N. Zheng et al., “You are how you touch”, IEEE ICNP, 2014; A. Acien et al., “BeCAPTCHA”, Eng. Appl. of AI, 2021; H. Khan et al., “Augmented reality-based mimicry attacks on behaviour-based smartphone authentication”, ACM MobiSys, 2018.')
  s.addNotes('[0:55] Không thay lớp nào. Kiểm tra thiết bị lo máy bị can thiệp, khuôn mặt chỉ khi được yêu cầu. Innate nhìn vào phần còn lại và chỉ làm được một phần, nên nó là lớp bổ sung. Cái Innate thêm vào: đọc đúng bước PIN, cần ít mẫu, có lý do, ví sở hữu. (Chỉ khi bị hỏi: phân tích hành vi đã có sản phẩm thương mại như BioCatch.) → Giá trị cuối cùng là gì?')
}

// ---- 8 Impact and what comes next
{
  const s = pres.addSlide({ masterName: 'DARK' }); head(s, 8, 'Impact and next', true)
  s.addText('Stop the transfer before the money leaves', { placeholder: 'title' })
  card(s, 0.75, 1.55, 7.35, 3.25, TEAL)
  T(s, 'up to', { x: 1.05, y: 1.75, w: 2, h: 0.35, fontSize: 16, color: MIST })
  T(s, '73%', { x: 1.0, y: 2.05, w: 3.6, h: 1.4, fontFace: H, fontSize: 96, bold: true, color: MINT, valign: 'middle' })
  T(s, 'less loss from fraud by people who know the PIN', { x: 1.05, y: 3.5, w: 3.4, h: 0.65, fontFace: H, fontSize: 15, bold: true, color: 'FFFFFF' })
  ;[['PIN check alone', 1, CORAL], ['With Innate', 0.27, MINT]].forEach(([t, v, c], i) => {
    const y = 1.85 + i * 0.88
    T(s, t, { x: 4.85, y, w: 2.9, h: 0.28, fontSize: 12, bold: true, color: 'FFFFFF' })
    card(s, 4.85, y + 0.32, 2.95 * v, 0.34, c)
  })
  T(s, 'Best case: they cannot pass the extra check. Not for transfers the victim makes.', { x: 4.85, y: 3.72, w: 3.0, h: 0.45, fontSize: 10, color: MIST })
  T(s, 'Loss = transfers × fraud rate × amount × share let through', { x: 1.05, y: 4.35, w: 6.8, h: 0.28, fontSize: 12, color: MIST })
  ;[['banknote', 'For users', 'A pause or a second check while the money is still theirs.'], ['shield-check', 'For the wallet', 'Fewer losses and disputes, on top of the checks it already runs.'], ['touch', 'At scale', 'Every account that confirms with a PIN. A light API, no new hardware.']].forEach(([ic, h, d], i) => {
    const y = 1.55 + i * 1.12
    card(s, 8.35, y, 4.23, 1.01, '0E2527')
    s.addImage({ path: A + 'icons/' + ic + '.png', x: 8.55, y: y + 0.18, w: 0.36, h: 0.36, altText: h })
    T(s, h, { x: 9.1, y: y + 0.13, w: 3.3, h: 0.3, fontFace: H, fontSize: 14, bold: true, color: MINT })
    T(s, d, { x: 9.1, y: y + 0.45, w: 3.3, h: 0.5, fontSize: 11.5, color: 'FFFFFF' })
  })
  cap(s, 'What we build next', 0.75, 4.98, 6, true)
  const NW = (11.83 - 3 * 0.18) / 4
  ;[['Data', 'public dataset', 'consented users, real phones'], ['Capture', 'web only', 'native SDK, paste and motion'], ['Attacks', 'our own bots', 'record real malware, retrain'], ['Model', 'LightGBM', 'deeper model: error 29% to 20% offline']].forEach(([h, now, next], i) => {
    const x = 0.75 + i * (NW + 0.18)
    card(s, x, 5.32, NW, 1.28, '0E2527')
    T(s, h, { x: x + 0.18, y: 5.43, w: NW - 0.3, h: 0.3, fontFace: H, fontSize: 14, bold: true, color: 'FFFFFF' })
    T(s, 'Today: ' + now, { x: x + 0.18, y: 5.76, w: NW - 0.3, h: 0.22, fontSize: 10.5, color: MUTED_D })
    T(s, 'Next: ' + next, { x: x + 0.18, y: 6.05, w: NW - 0.3, h: 0.45, fontSize: 11, bold: true, color: MINT })
  })
  src(s, 'G. Stragapede et al., “TypeFormer: Transformers for mobile keystroke biometrics”, Neural Computing and Applications, 2024 (arXiv:2212.13075).', true)
  s.addNotes('[1:00] Với gian lận do người biết PIN, tối đa giảm 73% thiệt hại kỳ vọng: trường hợp tốt nhất, khi họ không qua được bước kiểm tra thêm. Không cứu được người tự chuyển tiền cho kẻ lừa. Tiếp theo: dữ liệu thật có đồng ý, SDK native, mã độc thật, model sâu hơn (một lần chạy thử, chưa đưa vào sản phẩm). → Và chúng em là ai. (Chỉ khi bị hỏi: bot đã biết nhịp của nạn nhân hiện vẫn qua 82%.)')
}

// ---- 9 Thank you: who we are and how Innate was built
{
  const s = pres.addSlide({ masterName: 'COVER' })
  s.background = { color: INK }
  T(s, 'Thank you', { x: 0.75, y: 0.45, w: 7, h: 0.9, fontFace: H, fontSize: 54, bold: true, color: 'FFFFFF', valign: 'middle' })
  T(s, [{ text: 'PIN is what you know. ', options: { color: 'FFFFFF' } }, { text: 'Innate is how you are.', options: { color: MINT } }], { x: 0.75, y: 1.45, w: 8, h: 0.35, fontFace: H, fontSize: 16, bold: true })
  // logos, right aligned on the title line
  const sep = (x) => s.addShape(pres.shapes.LINE, { x, y: 0.68, w: 0, h: 0.44, line: { color: '3A5557', width: 1 } })
  s.addImage({ path: A + 'odylytics-on-dark.png', x: 7.52, y: 0.9 - 0.95 * 549 / 1813, w: 1.9, h: 1.9 * 549 / 1813, altText: 'Odylytics' })
  sep(9.65)
  s.addImage({ path: A + 'hcmut.png', x: 9.88, y: 0.79, w: 0.22 * 5.3892, h: 0.22, altText: 'HCMUT' })
  sep(11.28)
  s.addImage({ path: A + 'uts.png', x: 11.49, y: 0.9 - 0.557 * 0.46, w: 0.46 * 2.3622, h: 0.46, altText: 'UTS' })
  ;[['quan-a', 'Quan M. Nguyen', ' (1)', 'AI Engineer'], ['quan-b', 'Quan M. Nguyen', ' (2)', 'Digital Marketing'], ['nghia', 'Nghia T. Tran', '', 'Fullstack Engineer']].forEach(([f, n, no, r], i) => {
    const x = 0.75 + i * 2.78
    card(s, x, 2.15, 2.63, 2.6, '0E2527')
    s.addImage({ path: A + 'team/' + f + '.png', x: x + 0.54, y: 2.3, w: 1.55, h: 1.55, altText: n + no })
    T(s, [{ text: n }, ...(no ? [{ text: no, options: { fontSize: 10.5, color: MUTED_D, bold: false } }] : [])], { x, y: 3.95, w: 2.63, h: 0.32, fontFace: H, fontSize: 14.5, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' })
    card(s, x + 0.31, 4.33, 2.01, 0.31, '16393A')
    T(s, r, { x: x + 0.31, y: 4.33, w: 2.01, h: 0.31, fontSize: 11.5, bold: true, color: MINT, align: 'center', valign: 'middle' })
  })
  const QX = 9.12, QW = 3.46
  card(s, QX, 2.15, QW, 2.6, MIST)
  card(s, QX + 0.18, 2.33, 1.5, 1.5, 'FFFFFF')
  s.addImage({ path: A + 'qr-innate-round.png', x: QX + 0.24, y: 2.39, w: 1.38, h: 1.38, altText: 'QR code for ' + URL, hyperlink: { url: 'https://' + URL } })
  T(s, 'Scan.\nTry it.\nBreak it.', { x: QX + 1.88, y: 2.55, w: 1.45, h: 1.1, fontFace: H, fontSize: 17, bold: true })
  T(s, URL, { x: QX + 0.18, y: 3.93, w: QW - 0.3, h: 0.25, fontFace: H, fontSize: 11.5, bold: true, color: TEAL })
  T(s, 'github.com/Odylytics/Innate_Odylytics', { x: QX + 0.18, y: 4.2, w: QW - 0.3, h: 0.22, fontSize: 10.5, bold: true })
  T(s, 'Open source: code MIT, models CC BY-NC-SA', { x: QX + 0.18, y: 4.44, w: QW - 0.3, h: 0.22, fontSize: 9.5, color: MUTED })
  s.addImage({ path: A + 'clear.png', x: QX + 0.18, y: 4.18, w: QW - 0.36, h: 0.26, altText: 'Source code on GitHub', hyperlink: { url: 'https://github.com/Odylytics/Innate_Odylytics' } })
  T(s, [{ text: 'BUILT IN ' }, { text: '10 DAYS', options: { color: 'FF5A4A' } }, { text: ':  23 NOV TO 2 DEC 2026' }], { x: 0.75, y: 5.05, w: 11.83, h: 0.3, align: 'center', fontFace: H, fontSize: 11, bold: true, charSpacing: 2, color: MINT, valign: 'middle' })
  const CW = 11.83 / 4
  ;[CORAL, AMBER, JADE].forEach((c, i) => s.addShape(pres.shapes.LINE, { x: 0.75 + (i + 0.5) * CW, y: 5.62, w: CW, h: 0, line: { color: c, width: 2.5 } }))
  ;[['23 Nov', 'Papers, plan, first scoring API'], ['24 to 26 Nov', 'Name, web demo, tests on real data'], ['27 to 29 Nov', '97-person test, phone app, PIN lock'], ['30 Nov to 2 Dec', 'Typed step-up, audit, hand-in']].forEach(([h, d], i) => {
    const x = 0.75 + i * CW
    const c = [CORAL, AMBER, JADE, MINT][i]
    dot(s, x + CW / 2 - 0.14, 5.48, c, 0.28)
    T(s, h, { x, y: 5.86, w: CW, h: 0.28, align: 'center', fontFace: H, fontSize: 13, bold: true, color: c })
    T(s, d, { x, y: 6.16, w: CW, h: 0.26, fontSize: 11, color: 'FFFFFF', align: 'center' })
  })
  card(s, 0.75, 6.62, 11.83, 0.55, '0E2527')
  const num = (n, d, last) => [{ text: n + ' ', options: { fontFace: H, fontSize: 18, bold: true, color: MINT } }, { text: d + (last ? '' : '          '), options: { fontSize: 12, color: 'DCE7E6' } }]
  T(s, [...num('250+', 'commits'), ...num('30+', 'experiments'), ...num('114', 'automated tests'), ...num('2', 'models trained by us', true)], { x: 0.75, y: 6.62, w: 11.83, h: 0.55, align: 'center', valign: 'middle' })
  s.addNotes('[0:30] Quân (1) kỹ sư AI, Quân (2) digital marketing, Nghĩa kỹ sư fullstack. 10 ngày, hơn 250 commit, 114 bài test, mã mở. Mời ban giám khảo quét mã, thử phá. Cảm ơn.')
}

if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify(BOXES))
;(async () => { await pres.writeFile({ fileName: OUT }); await applyTheme(OUT, THEME); console.log('wrote', OUT) })()
