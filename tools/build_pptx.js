// Editable Innate deck (PPTX). Run: NODE_PATH=<dir with pptxgenjs> node tools/build_pptx.js <out.pptx> <team> <web url>
// Needs: npm --prefix tools i pptxgenjs. Fonts: Sora (headings) + Manrope (body) per the Innate Brand Identity Kit; install them to edit with the intended look.
const fs = require('fs')
const path = require('path')
const pptxgen = require('pptxgenjs')
const { applyTheme } = require('./lib/apply_theme.js')
const A = path.join(__dirname, 'assets') + '/'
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

const footer = (dark) => [{ image: { path: A + (dark ? 'lockup-dark.png' : 'lockup-ink.png'), x: 0.75, y: 6.8, w: 1.34, h: 1.34 / 5.0420 } }]
for (const [name, dark] of [['LIGHT', false], ['DARK', true]]) {
  pres.defineSlideMaster({
    title: name, background: { color: dark ? INK : CLOUD },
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
  for (let k = 1; k <= 9; k++) { const c = k === i ? (dark ? MINT : JADE) : (dark ? '2C4547' : STONE); s.addShape(pres.shapes.OVAL, { x: 12.58 - (9 - k) * 0.2 - 0.1, y: 0.47, w: 0.1, h: 0.1, fill: { color: c }, line: { color: c, width: 0 } }) }
}
const src = (s, text, dark) => T(s, 'Sources: ' + text, { x: 2.45, y: 6.7, w: 8.95, h: 0.5, fontSize: 9, italic: true, color: dark ? MUTED_D : MUTED, valign: 'middle' })
const cap = (s, text, x, y, w, dark) => T(s, text.toUpperCase(), { x, y, w, h: 0.25, fontSize: 11, bold: true, charSpacing: 2, color: dark ? MINT : TEAL })

// ---- 1 Cover
{
  const s = pres.addSlide({ masterName: 'COVER' })
  s.addImage({ path: A + 'lockup-dark.png', x: 0.75, y: 0.6, w: 2.1, h: 2.1 / 5.0420, altText: 'innate' })
  s.addShape(pres.shapes.RECTANGLE, { x: 3.12, y: 0.62, w: 0.012, h: 0.4, fill: { color: '3A5557' }, line: { color: '3A5557', width: 0 } })
  T(s, 'Powered by', { x: 3.3, y: 0.62, w: 1.2, h: 0.4, fontSize: 13, color: MUTED_D, valign: 'middle' })
  s.addImage({ path: A + 'odylytics-on-dark.png', x: 4.45, y: 0.6, w: 1.4, h: 1.4 * 549 / 1813, altText: 'Odylytics' })
  cap(s, 'MoMo Tech Contest 2026  ·  Cybersecurity + Anti-fraud', 0.75, 2.2, 8, true)
  T(s, 'Silent human verification for every transfer', { x: 0.75, y: 2.6, w: 8.6, h: 2.0, fontFace: H, fontSize: 44, bold: true, color: 'FFFFFF', lineSpacingMultiple: 0.98 })
  T(s, 'Innate is a risk-scoring layer for wallet transfers. A small machine-learning model, shipped as an SDK and an API, learns how each person taps their PIN and flags bots and impostors.', { x: 0.75, y: 4.4, w: 6.9, h: 1.2, fontSize: 16, color: MUTED_D, lineSpacingMultiple: 1.15 })
  T(s, 'Your behavior is your signature', { x: 0.75, y: 5.95, w: 7, h: 0.4, fontFace: H, fontSize: 20, bold: true, color: MINT })
  T(s, 'Team Odylytics  ·  Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran', { x: 0.75, y: 6.85, w: 8, h: 0.3, fontSize: 11.5, color: MUTED_D })
  // partner logos, white on the dark cover, bottom right, centred on the team line
  const LX = 9.57, CY = 6.98
  s.addImage({ path: A + 'hcmut.png', x: LX, y: CY - 0.15, w: 0.30 * 5.3892, h: 0.30, altText: 'HCMUT' })
  s.addShape(pres.shapes.RECTANGLE, { x: LX + 1.617 + 0.15, y: CY - 0.25, w: 0.01, h: 0.5, fill: { color: '3A5557' }, line: { color: '3A5557', width: 0 } })
  s.addImage({ path: A + 'uts.png', x: LX + 1.617 + 0.31, y: CY - 0.23, w: 0.46 * 2.3622, h: 0.46, altText: 'UTS' })
  s.addNotes('Open with the one-line promise: a layer that verifies the human at the moment of transfer, with no extra step for the owner.')
}

// ---- 2 Problem: red numbers first, then the picture of the attack, then the two ways in
{
  const RED = 'D92D20'
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 1, 'Problem')
  s.addText("Fraud now arrives with the right PIN, on the owner’s phone", { placeholder: 'title' })
  // 1) the scale, in red
  const NW = 3.74, NG = (11.83 - 3 * NW) / 2
  ;[['8 trillion+', 'VND lost to online scams in Vietnam in 2025'], ['34%', 'of Vietnamese smartphone users hit by a malware incident in 2025, up from 23%'], ['931', 'malware variants posing as popular apps to steal data or take over phones (Vietnam, 2025)']].forEach(([n, d], i) => {
    const x = 0.75 + i * (NW + NG)
    T(s, n, { x, y: 1.5, w: NW, h: 0.7, fontFace: H, fontSize: 40, bold: true, color: RED, valign: 'middle' })
    T(s, d, { x, y: 2.2, w: NW - 0.1, h: 0.5, fontSize: 11.5, color: MUTED })
  })
  hair(s, 0.75, 2.85, 11.83, STONE)
  // 2) what it looks like
  s.addImage({ path: A + 'fraud-phones.png', x: 0.75, y: 3.0, w: 3.5, h: 2.7, altText: 'Illustration: a fake Security Update app asks for full control of the phone; then the transfer screen shows remote control active while the PIN keys are tapped by themselves' })
  T(s, 'Fake app asks for control', { x: 0.75, y: 5.72, w: 1.7, h: 0.4, fontSize: 9.5, color: MUTED, align: 'center' })
  T(s, 'Transfer taps itself', { x: 2.55, y: 5.72, w: 1.7, h: 0.4, fontSize: 9.5, color: MUTED, align: 'center' })
  // 3) the two ways in
  const SX = 6.65, SW = 1.2, SG = 0.25
  const lane = (y, tag, name, note, steps) => {
    T(s, tag, { x: 4.6, y, w: 0.4, h: 0.5, fontFace: H, fontSize: 26, bold: true, color: JADE })
    T(s, [{ text: name + '\n', options: { bold: true, fontFace: H, fontSize: 12 } }, { text: note, options: { fontSize: 10, color: MUTED } }], { x: 5.0, y: y + 0.03, w: 1.55, h: 1.1 })
    steps.forEach((t, i) => {
      const x = SX + i * (SW + SG)
      s.addShape(pres.shapes.RECTANGLE, { x, y, w: SW, h: 1.1, fill: { color: 'FFFFFF' }, line: { color: STONE, width: 0.75 } })
      T(s, t, { x: x + 0.12, y, w: SW - 0.24, h: 1.1, fontSize: 11.5, valign: 'middle' })
      if (i < 2) link(s, x + SW, x + SW + SG, y + 0.55, JADE, 0.03)
    })
    link(s, SX + 3 * SW + 2 * SG, 10.95, y + 0.55, JADE, 0.03)
  }
  lane(3.05, 'A', 'Remote-control\nmalware', 'Abuses the Android\nAccessibility permission', ['Fake APK gets screen control', 'Reads the screen and the OTP', 'Taps the transfer itself'])
  lane(4.5, 'B', 'Someone who\nknows the PIN', 'A relative, a colleague,\na thief', ['Sees or guesses the PIN', 'Holds the unlocked phone', 'Confirms the transfer'])
  s.addShape(pres.shapes.RECTANGLE, { x: 10.95, y: 3.05, w: 1.63, h: 2.55, fill: { color: INK }, line: { color: INK, width: 0 } })
  T(s, "TODAY'S CHECKS", { x: 11.08, y: 3.17, w: 1.45, h: 0.22, fontSize: 8.5, bold: true, charSpacing: 1.5, color: MINT })
  ;['Device is trusted', 'PIN is correct', 'OTP was entered', 'Session is valid'].forEach((t, i) => dl(s, 11.08, 3.52 + i * 0.37, 0.3, JADE, 0.1, t, { w: 1.4, fontSize: 10, color: 'FFFFFF' }))
  hair(s, 11.08, 5.05, 1.4, '2C4547')
  dl(s, 11.08, 5.13, 0.3, CORAL, 0.12, 'Money leaves', { w: 1.4, fontFace: H, fontSize: 11, bold: true, color: 'FFFFFF' })
  s.addShape(pres.shapes.RECTANGLE, { x: 0.75, y: 6.1, w: 11.83, h: 0.52, fill: { color: MIST }, line: { color: MIST, width: 0 } })
  T(s, 'Face and fingerprint unlock fall back to the PIN. Every check passes. None asks who is touching the screen.', { x: 0.95, y: 6.1, w: 11.43, h: 0.52, fontFace: H, fontSize: 14, bold: true, color: INK, valign: 'middle', align: 'center' })
  src(s, 'Ministry of Public Security via VnEconomy, 2026; nTrust (National Cybersecurity Association) via VietNamNet, 2026. Attack steps: Fratantonio et al., IEEE S&P 2017; Malwarebytes, 2026. Phones are illustrations.')
  s.addNotes('Open with the numbers: over VND 8 trillion lost to online scams in Vietnam in 2025 (all scam types), a third of Vietnamese smartphone users hit by a malware incident, and hundreds of malware variants posing as popular apps to take over phones. Then the picture: a fake update asks for full control, and the transfer taps itself. Two ways in: malware, or someone who knows the PIN. In both cases every credential check passes, so the wallet cannot tell who is touching the screen.')
}

// ---- 3 Solution
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 2, 'Solution')
  s.addText('Everyone taps the same PIN differently. Innate learns yours', { placeholder: 'title' })
  const hold = { A: [48.0, 57.0, 59.0, 57.0, 53.0, 49.0], B: [83.0, 88.0, 81.0, 74.0, 51.0, 69.0] }, gap = { A: [202.0, 209.0, 174.0, 166.0, 208.0], B: [232.0, 273.0, 205.0, 253.0, 194.0] }
  const common = { barDir: 'col', chartColors: [TEAL, JADE], showLegend: false, showTitle: false, showValue: false, catAxisLabelFontFace: B, catAxisLabelFontSize: 11, catAxisLabelColor: INK, catAxisLineShow: false, valAxisLabelFontFace: B, valAxisLabelFontSize: 10, valAxisLabelColor: MUTED, valAxisLineShow: false, valGridLine: { color: STONE, size: 0.5 }, catGridLine: { style: 'none' }, barGapWidthPct: 40, valAxisMinVal: 0 }
  T(s, 'Same PIN 147258, two people, real recordings', { x: 0.75, y: 1.9, w: 7.0, h: 0.3, fontFace: H, fontSize: 14, bold: true })
  ;[[TEAL, 'Person A', 0.75], [JADE, 'Person B', 2.0]].forEach(([c, t, x]) => dl(s, x, 2.28, 0.25, c, 0.13, t, { w: 1.0, fontSize: 11, color: MUTED }))
  T(s, 'Time the finger stays on the key (ms)', { x: 0.75, y: 2.65, w: 3.4, h: 0.25, fontSize: 11, bold: true, color: TEAL })
  s.addChart(pres.charts.BAR, [{ name: 'Person A', labels: ['1', '4', '7', '2', '5', '8'], values: hold.A }, { name: 'Person B', labels: ['1', '4', '7', '2', '5', '8'], values: hold.B }], Object.assign({}, common, { x: 0.65, y: 2.9, w: 3.65, h: 2.5, valAxisMaxVal: 100, valAxisMajorUnit: 25 }))
  T(s, 'Time between taps (ms)', { x: 4.5, y: 2.65, w: 3.4, h: 0.25, fontSize: 11, bold: true, color: TEAL })
  s.addChart(pres.charts.BAR, [{ name: 'Person A', labels: ['1-4', '4-7', '7-2', '2-5', '5-8'], values: gap.A }, { name: 'Person B', labels: ['1-4', '4-7', '7-2', '2-5', '5-8'], values: gap.B }], Object.assign({}, common, { x: 4.4, y: 2.9, w: 3.5, h: 2.5, valAxisMaxVal: 300, valAxisMajorUnit: 100 }))
  vhair(s, 8.3, 1.95, 3.5)
  cap(s, 'Evidence Innate reads', 8.7, 1.95, 3.9)
  const R_ = [['PIN rhythm', 'hold time, gap, landing spot on each key'], ['Transfer form', 'typed, pasted or set by a script'], ['Touch and swipe', 'a finger, or machine-uniform strokes'], ['Context', 'new recipient, unusual amount']]
  R_.forEach(([h, d_], i) => {
    const y = 2.4 + i * 0.7
    T(s, String(i + 1), { x: 8.7, y, w: 0.35, h: 0.4, fontFace: H, fontSize: 18, bold: true, color: JADE })
    T(s, [{ text: h + '\n', options: { bold: true, fontSize: 14 } }, { text: d_, options: { fontSize: 12, color: MUTED } }], { x: 9.15, y, w: 3.4, h: 0.62 })
  })
  T(s, 'Unsure? A copied sentence adds signal.', { x: 8.7, y: 5.2, w: 3.9, h: 0.3, fontSize: 11.5, italic: true, color: MUTED })
  s.addShape(pres.shapes.RECTANGLE, { x: 0.75, y: 5.75, w: 11.83, h: 0.62, fill: { color: MIST }, line: { color: MIST, width: 0 } })
  T(s, [{ text: 'One risk score, not four gates in a row. ', options: { bold: true } }, { text: 'Four blocking gates at 95% each would stop nearly 1 in 5 genuine owners. Two checks (bot, owner) also stand alone, but only ever ask for one more step.' }], { x: 0.75, y: 5.75, w: 11.83, h: 0.62, fontSize: 13, align: 'center', valign: 'middle' })
  src(s, 'Chart: two participants of the StrokePIN dataset, Yao & Wang, IEEE TDSC 2026 (illustrative). Zheng et al., IEEE ICNP 2014.')
  s.addNotes('Same PIN, two people: the pattern of hold times and gaps is different and stable. Innate learns the owner pattern and checks it silently.')
}

// ---- 4 How it works
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 3, 'How it works')
  s.addText('One transfer, and the owner notices nothing', { placeholder: 'title' })
  s.addImage({ path: S + 'wallet-transfer.png', x: 1.12, y: 1.7, w: 2.2, h: 2.2 * 785 / 390, altText: 'Demo wallet send-money screen, where Innate scores the transfer' })
  T(s, 'Static demo wallet: the transfer form', { x: 0.75, y: 6.3, w: 2.95, h: 0.25, fontSize: 10, color: MUTED, align: 'center' })
  const X0 = 4.35, CW = 2.08
  const steps = [['1', 'Enter amount', 'The normal\ntransfer form.'], ['2', 'Tap the PIN', 'Timing and touch only.\nNever the digits.'], ['3', 'Confirm', 'The wallet calls\nInnate once.'], ['4', 'Innate scores', 'About 4 ms in tests,\nwith reasons.']]
  steps.forEach(([n, h, d], i) => {
    const x = X0 + i * CW, cx = x + CW / 2
    s.addShape(pres.shapes.OVAL, { x: cx - 0.21, y: 1.75, w: 0.42, h: 0.42, fill: { color: i === 3 ? JADE : INK }, line: { color: i === 3 ? JADE : INK, width: 0 } })
    T(s, n, { x: cx - 0.21, y: 1.75, w: 0.42, h: 0.42, fontFace: H, fontSize: 13, bold: true, color: i === 3 ? INK : 'FFFFFF', align: 'center', valign: 'middle' })
    if (i < 3) link(s, cx + 0.21, cx + CW - 0.21, 1.96, STONE)
    T(s, h, { x, y: 2.3, w: CW, h: 0.35, fontFace: H, fontSize: 15, bold: true, align: 'center' })
    T(s, d, { x, y: 2.72, w: CW, h: 0.55, fontSize: 12, color: MUTED, align: 'center' })
  })
  hair(s, X0, 3.55, 8.23)
  cap(s, 'Then one of three things happens', X0, 3.72, 8.23)
  const OW = 2.74
  const out = [[JADE, 'allow', 'The owner sees nothing.\nThe transfer completes\nas usual.'], [AMBER, 'step_up', "Doubtful, or the bot or\nowner check is low: face,\nOTP or a typed sentence."], [CORAL, 'hold', 'Bot-like or high risk:\ntransfer paused until the\nowner confirms; ops review.']]
  out.forEach(([c, h, d], i) => {
    const x = X0 + i * OW, cx = x + OW / 2
    dot(s, cx - 0.07, 4.22, c)
    T(s, h, { x, y: 4.47, w: OW, h: 0.35, fontFace: H, fontSize: 17, bold: true, align: 'center' })
    T(s, d, { x, y: 4.9, w: OW, h: 0.8, fontSize: 13, color: MUTED, align: 'center' })
  })
  T(s, [{ text: 'Set-up is a few normal PIN entries. ', options: { bold: true } }, { text: 'Bot detection needs none.' }], { x: X0, y: 5.85, w: 8.23, h: 0.4, fontSize: 12, align: 'center' })
  src(s, 'Wiefling et al., ACM TOPS 2023 and ACSAC 2020 (users find risk-based step-up more usable than 2FA). Latency: team benchmark, 300 requests, one laptop, network excluded.')
  s.addNotes('Walk the four steps; the owner only ever types the PIN. Branches map to flows the wallet already runs.')
}

// ---- 7 AI and research basis
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 4, 'AI and research basis')
  s.addText('A silent layer between the touch screen and the wallet', { placeholder: 'title' })
  // exploded stack drawn by tools/assets/arch-stack.py; label anchors come from arch-labels.json (inches inside the image)
  const L = JSON.parse(fs.readFileSync(path.join(__dirname, 'assets', 'arch-labels.json'), 'utf8'))
  const K = 7.35 / L.size[0], OX = 0.75 - 0.12 * (7.35 / L.size[0]), OY = 2.2 - 0.75 * (7.35 / L.size[0])
  const X = (v) => OX + v * K, Y = (v) => OY + v * K
  s.addImage({ path: A + 'arch-stack.png', x: OX, y: OY, w: L.size[0] * K, h: L.size[1] * K, altText: 'Exploded view: touch screen on top, the Innate layer as a glass screen in the middle, the wallet app and money transfer below; three charts of biometric data feed the Innate layer' })
  cap(s, 'Biometric data', 0.75, 1.8, 2.4)
  ;['Hold time on each key', 'Gap between taps', 'Where it lands'].forEach((t, i) => T(s, t, { x: X(0.12), y: Y(L.cards[i][1] + L.card_wh[1] + 0.04), w: L.card_wh[0] * K + 0.3, h: 0.25, fontSize: 10.5, color: MUTED }))
  ;[['touch', 'Touch screen', 'PIN taps and swipes', false], ['innate', 'Innate', 'scores each transfer', true], ['wallet', 'Wallet app', 'PIN, OTP, face, device', false], ['core', 'Money transfer', 'the wallet\'s core', false]].forEach(([k, h, d, hi]) => {
    const [ax, ay] = L.layers[k]
    s.addShape(pres.shapes.LINE, { x: X(ax) + 0.06, y: Y(ay), w: 0.3, h: 0, line: { color: hi ? JADE : '8AA0A3', width: 1 } })
    T(s, [{ text: h + '\n', options: { fontFace: H, bold: true, fontSize: 13, color: hi ? JADE : INK } }, { text: d, options: { fontSize: 10.5, color: MUTED } }], { x: X(ax) + 0.42, y: Y(ay) - 0.25, w: 1.6, h: 0.55 })
  })
  L.lens.forEach(([lx, ly], i) => T(s, String(i + 1), { x: X(lx) - 0.2, y: Y(ly) - 0.14, w: 0.4, h: 0.28, fontFace: H, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' }))
  // the three checks: one white card each
  const RX = 8.4, RW = 4.18
  cap(s, 'Three checks inside Innate', RX, 1.5, RW)
  ;[['Human or bot?', 'A finger, or a script? Bots tap too evenly.', 'Unseen bots: touch alone about 60% accurate; with motion 80 to 90% (BeCAPTCHA, 2021).'],
    ['The owner?', 'Does it match the owner\'s rhythm?', 'Best of 14 methods tested: 9.6% error (Killourhy & Maxion, 2009).'],
    ['A replay?', 'Is it a near copy of an earlier session?', 'Four minutes of practice beat a phone keystroke check 87% of the time (Khan et al., 2018).']].forEach(([h, d, r], i) => {
    const y = 1.88 + i * 1.3
    s.addShape(pres.shapes.RECTANGLE, { x: RX, y, w: RW, h: 1.2, fill: { color: 'FFFFFF' }, line: { color: 'C9D8D5', width: 1 } })
    s.addShape(pres.shapes.OVAL, { x: RX + 0.18, y: y + 0.17, w: 0.34, h: 0.34, fill: { color: JADE }, line: { color: JADE, width: 0 } })
    T(s, String(i + 1), { x: RX + 0.18, y: y + 0.17, w: 0.34, h: 0.34, fontFace: H, fontSize: 13, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' })
    T(s, h, { x: RX + 0.7, y: y + 0.13, w: RW - 0.9, h: 0.3, fontFace: H, fontSize: 15, bold: true })
    T(s, d, { x: RX + 0.7, y: y + 0.46, w: RW - 0.9, h: 0.26, fontSize: 11.5 })
    T(s, r, { x: RX + 0.7, y: y + 0.76, w: RW - 0.9, h: 0.38, fontSize: 9.5, italic: true, color: MUTED })
  })
  s.addShape(pres.shapes.RECTANGLE, { x: RX, y: 5.82, w: RW, h: 0.46, fill: { color: INK }, line: { color: INK, width: 0 } })
  ;[JADE, AMBER, CORAL].forEach((c, i) => dot(s, RX + 0.2 + i * 0.2, 5.98, c, 0.14))
  T(s, 'allow  ·  step_up  ·  hold', { x: RX + 0.95, y: 5.82, w: RW - 1.1, h: 0.46, fontFace: H, fontSize: 13, bold: true, color: 'FFFFFF', valign: 'middle' })
  T(s, 'One score, one plain reason per signal. No LLM on the decision path; the SDK keeps only timings and positions, never the PIN or text.', { x: RX, y: 6.33, w: RW, h: 0.5, fontSize: 9.5, color: MUTED })
  src(s, 'Acien et al., EAAI 2021; Killourhy & Maxion, DSN 2009; Khan et al., ACM MobiSys 2018; Freeman et al., NDSS 2016.')
  s.addNotes('Each check maps to a published result; the numbers shown are from those papers, not ours.')
}

// ---- 8 Evidence: three different charts (dot grid, comparison bars, stacked bars), plain words
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 5, 'Evidence')
  s.addText('On 97 real people: owners pass, impostors mostly do not', { placeholder: 'title' })
  dl(s, 0.75, 1.42, 0.25, JADE, 0.13, 'Allowed, nothing asked', { w: 2.2, fontSize: 11, color: MUTED })
  dl(s, 3.15, 1.42, 0.25, AMBER, 0.13, 'Asked for one more check', { w: 2.4, fontSize: 11, color: MUTED })
  dl(s, 5.75, 1.42, 0.25, CORAL, 0.13, 'Held', { w: 1, fontSize: 11, color: MUTED })
  const PW = 3.74, PG = (11.83 - 3 * PW) / 2, PY = 1.85, PH = 4.3
  const X0 = (i) => 0.75 + i * (PW + PG)
  const panel = (i, title, sub) => {
    const x = X0(i)
    s.addShape(pres.shapes.RECTANGLE, { x, y: PY, w: PW, h: PH, fill: { color: 'FFFFFF' }, line: { color: 'C9D8D5', width: 1 } })
    T(s, title, { x: x + 0.25, y: PY + 0.18, w: PW - 0.5, h: 0.32, fontFace: H, fontSize: 14, bold: true })
    T(s, sub, { x: x + 0.25, y: PY + 0.52, w: PW - 0.5, h: 0.25, fontSize: 10.5, color: MUTED })
    return x
  }
  // 1 owner: 100 dots
  {
    const x = panel(0, 'The real owner', '1,164 transfers, shown as 100')
    const d = 0.19, pitch = 0.25, gx = x + (PW - (9 * pitch + d)) / 2, gy = PY + 0.95
    for (let k = 0; k < 100; k++) {
      const c = k < 77 ? JADE : k < 99 ? AMBER : CORAL
      dot(s, gx + (k % 10) * pitch, gy + Math.floor(k / 10) * pitch, c, d)
    }
    T(s, '77 of 100 owners notice nothing', { x: x + 0.25, y: PY + 3.5, w: PW - 0.5, h: 0.3, fontFace: H, fontSize: 13, bold: true })
    T(s, '22 get one extra check, 1 is held.', { x: x + 0.25, y: PY + 3.82, w: PW - 0.5, h: 0.5, fontSize: 10.5, color: MUTED })
  }
  // 2 impostor: three comparison bars, out of 100
  {
    const x = panel(1, 'Someone who knows the PIN', '2,328 attempts: how many of 100 get in')
    const BW = 2.6
    ;[['PIN alone', 100, 'B4C4C3'], ['Innate, rules only', 89, '8CA2A4'], ['Innate, with learning', 17, TEAL]].forEach(([t, v, c], i) => {
      const y = PY + 1.05 + i * 0.78
      T(s, t, { x: x + 0.25, y, w: PW - 0.5, h: 0.25, fontSize: 11.5, bold: true })
      s.addShape(pres.shapes.RECTANGLE, { x: x + 0.25, y: y + 0.28, w: BW * v / 100, h: 0.34, fill: { color: c }, line: { color: c, width: 0 } })
      T(s, String(v), { x: x + 0.25 + BW * v / 100 + 0.1, y: y + 0.28, w: 0.6, h: 0.34, fontFace: H, fontSize: 18, bold: true, valign: 'middle', color: INK })
    })
    T(s, '17 get through, not 100', { x: x + 0.25, y: PY + 3.5, w: PW - 0.5, h: 0.3, fontFace: H, fontSize: 13, bold: true })
    T(s, 'Impostor tested on a different phone.', { x: x + 0.25, y: PY + 3.82, w: PW - 0.5, h: 0.5, fontSize: 10.5, color: MUTED })
  }
  // 3 bots: stacked bars
  {
    const x = panel(2, 'Bots', 'Scripted attacks, share of attempts')
    const BW = PW - 0.5
    ;[['Simple script: even taps, noise', [0, 0, 100]], ['Copy of a real session (within 10%)', [0, 0, 100]], ['Bot sampling human rhythms', [2, 63, 34]]].forEach(([t, v], i) => {
      const y = PY + 1.05 + i * 0.78
      T(s, t, { x: x + 0.25, y, w: PW - 0.5, h: 0.25, fontSize: 11.5, bold: true })
      let cx = x + 0.25
      v.forEach((n, j) => {
        if (!n) return
        const w = BW * n / 100, c = [JADE, AMBER, CORAL][j]
        s.addShape(pres.shapes.RECTANGLE, { x: cx, y: y + 0.28, w, h: 0.34, fill: { color: c }, line: { color: 'FFFFFF', width: 1 } })
        if (n >= 12) T(s, String(n), { x: cx, y: y + 0.28, w, h: 0.34, fontSize: 11, bold: true, color: j === 1 ? INK : 'FFFFFF', align: 'center', valign: 'middle' })
        cx += w
      })
    })
    T(s, 'Simple bots are all held', { x: x + 0.25, y: PY + 3.5, w: PW - 0.5, h: 0.3, fontFace: H, fontSize: 13, bold: true })
    T(s, 'Hardest one: 97% held or asked.', { x: x + 0.25, y: PY + 3.82, w: PW - 0.5, h: 0.5, fontSize: 10.5, color: MUTED })
  }
  T(s, 'A PIN alone lets every impostor in. With Innate, 17 get through, and owners see one extra check about 1 time in 4.', { x: 0.75, y: 6.25, w: 11.83, h: 0.3, fontSize: 13, bold: true, color: TEAL, align: 'center' })
  src(s, 'Team evaluation on StrokePIN (Yao & Wang, IEEE TDSC 2026): 97 people, each tested by models that never saw them; protocol after Georgiev et al., AsiaCCS 2022. Rule shown: score alone, A 0.25, B 0.55. Live app (A 0.35 plus two stand-alone checks, same test): owners asked 11%, impostors in 27%.')
  s.addNotes('Left: 100 owner transfers, 77 pass silently. Middle: of 100 impostors who know the PIN, 100 get through with a PIN alone, 89 with the rules only, 17 with the learned models (best case: different phone). Right: simple bots are all held; the hardest simple bot, one that samples human rhythms, is held or challenged 97% of the time. Bots that copy the owner\'s own rhythm still pass 77 to 89%.')
}

// ---- 5 What changes for the wallet: how it plugs in, how to roll it out, what the wallet gets
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 6, 'What changes for the wallet')
  s.addText('Fits under the wallet’s checks and adds one signal', { placeholder: 'title' })
  cap(s, 'How it plugs in', 0.75, 1.5, 4)
  const BW = 3.55, BG = (11.83 - 3 * BW) / 2
  ;[['In the app', 'Innate SDK', 'Records how the PIN is tapped: timing and position, never the digits.'],
    ['One call per transfer', 'Innate scoring API', 'Scores in about 4 ms and answers allow, step_up or hold, with reasons.'],
    ['The wallet’s call', 'Your existing flow', 'allow: continue. step_up: your face or OTP. hold: pause and alert ops.']].forEach(([c, h, d], i) => {
    const x = 0.75 + i * (BW + BG), y = 1.85
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: BW, h: 1.5, fill: { color: i === 1 ? MIST : 'FFFFFF' }, line: { color: i === 1 ? MIST : 'C9D8D5', width: 1 } })
    T(s, c.toUpperCase(), { x: x + 0.22, y: y + 0.17, w: BW - 0.44, h: 0.22, fontSize: 9.5, bold: true, charSpacing: 1.5, color: TEAL })
    T(s, h, { x: x + 0.22, y: y + 0.42, w: BW - 0.44, h: 0.32, fontFace: H, fontSize: 15, bold: true })
    T(s, d, { x: x + 0.22, y: y + 0.82, w: BW - 0.44, h: 0.6, fontSize: 12, color: MUTED })
    if (i < 2) link(s, x + BW, x + BW + BG, y + 0.75)
  })
  // rollout: a staircase
  cap(s, 'Rollout, proposed', 0.75, 3.75, 4)
  const SW = 1.82, SG = 0.2, SB = 6.4
  ;[['1  Shadow', 'Score only. Nothing changes for users.', 1.2, MIST], ['2  Step-up', 'Ask face or OTP when unsure.', 1.8, '8FE9CF'], ['3  Hold', 'Pause bot-like transfers.', 2.4, JADE]].forEach(([h, d, ht, c], i) => {
    const x = 0.75 + i * (SW + SG)
    s.addShape(pres.shapes.RECTANGLE, { x, y: SB - ht, w: SW, h: ht, fill: { color: c }, line: { color: c, width: 0 } })
    T(s, h, { x: x + 0.18, y: SB - ht + 0.15, w: SW - 0.36, h: 0.3, fontFace: H, fontSize: 14, bold: true, color: INK })
    T(s, d, { x: x + 0.18, y: SB - ht + 0.5, w: SW - 0.36, h: 0.68, fontSize: 11.5, color: INK })
  })
  // what the wallet gets
  const GX = 7.4, GW = 5.18
  cap(s, 'What the wallet gets', GX, 3.75, GW)
  ;[['Catches what passes today', 'Malware and PIN-knowers clear PIN, OTP and device checks.'], ['Silent for owners', '77% of owner transfers need no extra step.'], ['Reasons, not a black box', 'Every decision carries a plain reason for ops.'], ['The wallet stays in charge', 'Innate recommends. No LLM decides, no digits are kept.']].forEach(([h, d], i) => {
    const y = 4.08 + i * 0.6
    hair(s, GX, y, GW)
    T(s, h, { x: GX, y: y + 0.06, w: GW, h: 0.26, fontFace: H, fontSize: 13, bold: true })
    T(s, d, { x: GX, y: y + 0.32, w: GW, h: 0.24, fontSize: 11.5, color: MUTED })
  })
  src(s, 'Wiefling et al., ACM TOPS 2023 (users find risk-based step-up more usable than 2FA). Decision mix: Evidence slide. The rollout order is our proposal.')
  s.addNotes('What a wallet gets: one SDK in the app, one scoring call per transfer, and a recommendation the wallet maps onto its own flow. Roll out in shadow mode first (score only), then step-up, then hold. Evidence for the 77 percent and the malware and PIN-knower cases is on the Evidence slide.')
}

// ---- 6 Product (dark)
{
  const s = pres.addSlide({ masterName: 'DARK' }); head(s, 7, 'Product', true)
  s.addText('Live today: SDK, API, Try it page and demo wallet', { placeholder: 'title' })
  const lx = 0.75, ly = 2.0, lw = 6.7, ih = (lw - 0.24) * 1103 / 2000
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx, y: ly, w: lw, h: ih + 0.24, rectRadius: 0.12, fill: { color: '0A1112' }, line: { color: '2C4547', width: 0.75 } })
  s.addImage({ path: A + 'innate-home.png', x: lx + 0.12, y: ly + 0.12, w: lw - 0.24, h: ih, altText: 'Innate website on a laptop' })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx, y: ly + ih + 0.24, w: lw, h: 0.15, rectRadius: 0.06, fill: { color: 'C9D3D1' }, line: { color: 'C9D3D1', width: 0 } })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.2, y: 2.0, w: 1.55, h: 1.55, rectRadius: 0.1, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF', width: 0 } })
  s.addImage({ path: A + 'qr-innate.png', x: 8.25, y: 2.05, w: 1.45, h: 1.45, altText: 'QR code for innate.odylytics.com', hyperlink: { url: 'https://' + URL } })
  T(s, URL, { x: 10.0, y: 2.15, w: 2.6, h: 0.45, fontFace: H, fontSize: 17, bold: true, color: 'FFFFFF', hyperlink: { url: 'https://' + URL } })
  T(s, 'Scan on a phone, then tap Test our product. On a computer, open Demo.', { x: 10.0, y: 2.65, w: 2.55, h: 0.85, fontSize: 12, color: MUTED_D })
  const L = [['Try it on a phone, live scoring', 'Sign up, set your rhythm, then send money.'], ['Demo wallet and story, 90 seconds', 'Static walkthrough on a computer: PIN 159357.'], ['Scoring API with Swagger docs', 'Try every endpoint; each answer carries reasons.']]
  L.forEach(([h, d], i) => {
    const y = 3.9 + i * 0.85
    dl(s, 8.2, y, 0.3, MINT, 0.12, h, { w: 4.1, fontSize: 14, bold: true, color: 'FFFFFF' })
    T(s, d, { x: 8.45, y: y + 0.32, w: 4.1, h: 0.3, fontSize: 12, color: MUTED_D })
  })
  T(s, '112 automated tests  ·  4-tactic bot simulator + real-phone attack tests  ·  open source', { x: 0.75, y: 6.3, w: 11, h: 0.3, fontSize: 11, color: MUTED_D })
  src(s, 'Live product at innate.odylytics.com. Automated tests: server 89, bot simulator 8, phone input library 4, website 13.', true)
  s.addNotes('The Try it page on a phone scores live against the API: sign up, make up a practice PIN, type it 5 to 10 times, copy 3 short sentences, then send money; a step_up asks you to copy a new sentence. The demo wallet and the guided story are static walkthroughs on a computer; their decisions are illustrative. Scan the QR on a phone and tap Test our product.')
}

// ---- 9 Roadmap and limits: each known edge paired with its safety net today and what closes it
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 8, 'Limits and roadmap')
  s.addText('Where it stands, and how each gap closes', { placeholder: 'title' })
  const X = [0.75, 4.55, 8.35], W = [3.6, 3.6, 4.23]
  ;[['Known edge', 0], ['Safety net today', 1], ['What closes it', 2]].forEach(([t, i]) => cap(s, t, X[i], 1.85, W[i]))
  hair(s, 0.75, 2.2, 11.83, INK)
  const rows = [
    [CORAL, 'Bots that copy a rhythm', '27 to 89% pass', 'Naive bots and replays within\n10% were all held (see Evidence).', 'Real malware sessions on phones,\nthen retrain and recalibrate.'],
    [AMBER, 'Owners get asked too', '23% in our test (known recipients)', 'The step-up is the wallet\'s own\nface or OTP, never a block.', 'Tune the decision thresholds on the wallet\'s\nown data, starting in shadow mode.'],
    [AMBER, 'Web SDK blind spots', 'no pasted-text or motion signal', 'Rhythm, touch and swipe\nare still scored.', 'A native SDK that sees pasted\ntext and phone motion.'],
    ['8AA0A3', 'Public data only', '97 people, no real malware', 'Every figure is reproducible from\nthe submitted code, with intervals.', 'Consented volunteers, real bots,\nand the wallet\'s fraud labels.'],
  ]
  rows.forEach(([col, e, es, today, next], i) => {
    const y = 2.42 + i * 0.8
    if (i) hair(s, 0.75, y - 0.12, 11.83)
    dl(s, X[0], y, 0.3, col, 0.14, e, { w: W[0] - 0.27, fontFace: H, fontSize: 14, bold: true })
    T(s, es, { x: X[0] + 0.27, y: y + 0.32, w: W[0] - 0.27, h: 0.3, fontSize: 12, color: MUTED })
    T(s, today, { x: X[1], y: y + 0.03, w: W[1], h: 0.6, fontSize: 13, color: MUTED })
    T(s, next, { x: X[2], y: y + 0.03, w: W[2], h: 0.6, fontSize: 13 })
  })
  cap(s, 'Next bets', 0.75, 5.58, 4)
  const bets = [['A deeper AI model', 'In one test on 30 new people, errors fell from 29% to 20%.'], ['A longer typed sentence', 'Longer is better: impostors getting in fell from 81% to 49%.']]
  const BW = 5.8, BG = 11.83 - 2 * BW
  bets.forEach(([h, d], i) => {
    const x = 0.75 + i * (BW + BG)
    s.addShape(pres.shapes.RECTANGLE, { x, y: 5.86, w: BW, h: 0.66, fill: { color: MIST }, line: { color: MIST, width: 0 } })
    T(s, h, { x: x + 0.2, y: 5.92, w: BW - 0.4, h: 0.26, fontFace: H, fontSize: 12.5, bold: true, color: TEAL })
    T(s, d, { x: x + 0.2, y: 6.2, w: BW - 0.4, h: 0.26, fontSize: 11.5 })
  })
  src(s, 'Edges: team evaluation, Evidence slide. Stragapede et al., TypeFormer, 2024 (team run, 30 held-out people, not in the live API); Palin et al., MobileHCI 2019 (Aalto typing data); Wang et al., ActReal, arXiv 2026; Tey et al., NDSS 2013.')
  s.addNotes('Be direct about the weak spots, and pair each with what keeps it safe today and what closes it. Bots that copy a real rhythm pass 27 to 89 percent in our test, which is why Innate steps up instead of blocking. In our test (the score alone, thresholds 0.25 and 0.55) owners were asked for face or OTP on 23 percent of known-recipient transfers, never blocked, and the threshold is tuned on the wallet\'s own data, starting in shadow mode. The two bets on top: a fine-tuned transformer, single run and not yet in the API, and a longer typed phrase when unsure (the Try it page already asks for a short sentence).')
}

// ---- 10 Impact and thank you (dark): the loss equation, what Innate changes, and the close. No footer logo; sources line kept.
{
  const s = pres.addSlide({ masterName: 'DARKCLOSE' }); head(s, 9, 'Impact', true)
  s.addText('What it is worth: less loss, priced against friction', { placeholder: 'title' })
  T(s, 'A wallet’s fraud loss is four numbers multiplied. Innate changes the last one.', { x: 0.75, y: 1.5, w: 11.83, h: 0.3, fontSize: 15, color: MUTED_D })
  const TW = 2.5, TG = (11.83 - 4 * TW) / 3
  ;[['Transfers', 'volume the wallet moves', false], ['Fraud rate', 'share of transfers that are fraud', false], ['Loss per case', 'average amount stolen', false], ['Share let through', '100% with a PIN alone, 17% with Innate', true]].forEach(([h, d, hi], i) => {
    const x = 0.75 + i * (TW + TG), y = 1.9
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: TW, h: 0.9, fill: { color: hi ? '0F4F4C' : '0E2527' }, line: { color: hi ? MINT : '1F3C3E', width: hi ? 1.5 : 0.75 } })
    T(s, h, { x: x + 0.15, y: y + 0.12, w: TW - 0.3, h: 0.32, fontFace: H, fontSize: 14, bold: true, color: hi ? MINT : 'FFFFFF', align: 'center' })
    T(s, d, { x: x + 0.15, y: y + 0.48, w: TW - 0.3, h: 0.38, fontSize: 10.5, color: hi ? 'DCE7E6' : MUTED_D, align: 'center' })
    if (i < 3) T(s, '×', { x: x + TW, y, w: TG, h: 0.9, fontFace: H, fontSize: 22, color: MUTED_D, align: 'center', valign: 'middle' })
  })
  const K = [
    ['banknote', 'WHAT INNATE CHANGES', [{ text: '100%', options: { color: CORAL } }, { text: ' to ', options: { color: MUTED_D, fontSize: 18 } }, { text: '17%', options: { color: MINT } }], 'of people who know the PIN get through: up to 83% less expected loss from them.'],
    ['clock', 'WHAT IT COSTS', [{ text: '23%', options: { color: 'FFFFFF' } }], 'of owner transfers got one extra check in our test; 77% passed silently.'],
    ['shield-check', 'WHAT IS NEXT', [{ text: 'Shadow mode', options: { color: 'FFFFFF' } }], 'Score on the wallet\u2019s own data first, then step-up and hold.'],
  ]
  const KW = 3.75, KG = (11.83 - 3 * KW) / 2
  K.forEach(([ic, lab, big, cap_], i) => {
    const x = 0.75 + i * (KW + KG), y = 3.05
    s.addShape(pres.shapes.LINE, { x, y, w: KW, h: 0, line: { color: MINT, width: 1.25 } })
    s.addImage({ path: A + 'icons/' + ic + '.png', x, y: y + 0.15, w: 0.34, h: 0.34, altText: lab.toLowerCase() })
    T(s, lab, { x: x + 0.48, y: y + 0.15, w: KW - 0.5, h: 0.34, fontSize: 10.5, bold: true, charSpacing: 2, color: MINT, valign: 'middle' })
    T(s, big.map((r) => Object.assign({}, r, { options: Object.assign({ fontFace: H, bold: true, fontSize: 30 }, r.options) })), { x, y: y + 0.55, w: KW, h: 0.55, valign: 'middle' })
    T(s, cap_, { x, y: y + 1.12, w: KW - 0.2, h: 0.45, fontSize: 11, color: 'DCE7E6' })
  })
  // closing: no bar, just type and a large QR on a white square
  s.addShape(pres.shapes.LINE, { x: 0.75, y: 4.85, w: 11.83, h: 0, line: { color: '2C4547', width: 0.75 } })
  T(s, 'Thank you', { x: 0.75, y: 5.0, w: 7, h: 0.8, fontFace: H, fontSize: 44, bold: true, color: 'FFFFFF', valign: 'middle' })
  s.addText([{ text: 'PIN is what you know. ', options: { color: 'FFFFFF' } }, { text: 'Innate is how you are.', options: { color: MINT } }], { x: 0.75, y: 5.85, w: 8, h: 0.35, fontFace: H, fontSize: 16, bold: true, margin: 0, valign: 'middle' })
  T(s, 'Team Odylytics  ·  Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran', { x: 0.75, y: 6.25, w: 9, h: 0.28, fontSize: 12, color: 'DCE7E6' })
  T(s, 'Try it live', { x: 7.0, y: 5.2, w: 5.58, h: 0.3, fontSize: 12, color: 'DCE7E6', align: 'right' })
  T(s, URL, { x: 7.0, y: 5.5, w: 5.58, h: 0.55, fontFace: H, fontSize: 24, bold: true, color: MINT, align: 'right' })
  s.addNotes('Impact in one line: expected loss is transfers times fraud rate times loss per case times the share that gets through. Innate attacks the last factor: a PIN check alone lets every person who knows the PIN through, Innate lets 17 percent through in our test on 97 people, so up to 83 percent less expected loss from them (best case: the impostor used a different phone). The price is friction: 23 percent of normal owner transfers get one extra check, the wallet\'s own step-up, not a block. Next: shadow mode on the wallet\'s own data. Close: thank the judges and point to the link.')
}

if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify(BOXES))
;(async () => { await pres.writeFile({ fileName: OUT }); await applyTheme(OUT, THEME); console.log('wrote', OUT) })()
