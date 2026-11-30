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
const T = (s, text, o) => s.addText(fixq(text), Object.assign({ isTextBox: true, fontFace: B, fontSize: 14, color: INK, margin: 0, valign: 'top' }, o))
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
  T(s, 'Everyone taps a PIN in their own rhythm: how long the finger stays down, the gap between taps, where it lands. Innate learns that pattern and checks it silently on every transfer.', { x: 0.75, y: 4.4, w: 6.9, h: 1.2, fontSize: 16, color: MUTED_D, lineSpacingMultiple: 1.15 })
  T(s, 'Your behavior is your signature', { x: 0.75, y: 5.95, w: 7, h: 0.4, fontFace: H, fontSize: 20, bold: true, color: MINT })
  T(s, 'Team Odylytics  ·  Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran', { x: 6.2, y: 6.95, w: 6.38, h: 0.3, fontSize: 11, color: MUTED_D, align: 'right' })
  s.addNotes('Open with the one-line promise: a layer that verifies the human at the moment of transfer, with no extra step for the owner.')
}

// ---- 2 Problem
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 1, 'Problem')
  s.addText("Fraud now arrives with the right PIN, on the owner’s phone", { placeholder: 'title' })
  const lane = (y, tag, name, note, steps) => {
    T(s, tag, { x: 0.75, y, w: 0.5, h: 0.55, fontFace: H, fontSize: 30, bold: true, color: JADE })
    T(s, [{ text: name + '\n', options: { bold: true, fontFace: H, fontSize: 14 } }, { text: note, options: { fontSize: 11, color: MUTED } }], { x: 1.3, y: y + 0.05, w: 1.75, h: 1.1 })
    steps.forEach((t, i) => {
      const x = 3.2 + i * 2.05
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 1.75, h: 1.2, rectRadius: 0.1, fill: { color: 'FFFFFF' }, line: { color: STONE, width: 0.75 } })
      T(s, String(i + 1), { x: x + 0.15, y: y + 0.1, w: 0.3, h: 0.25, fontFace: H, fontSize: 11, bold: true, color: TEAL })
      T(s, t, { x: x + 0.15, y: y + 0.4, w: 1.55, h: 0.7, fontSize: 12.5 })
      if (i < 2) link(s, x + 1.75, x + 2.05, y + 0.6, JADE, 0.04)
    })
  }
  lane(1.95, 'A', 'Remote-control malware', 'Abuses Accessibility,\ne.g. ToxicPanda 2.0', ['A fake APK gets\nscreen control', 'It reads the screen\nand the OTP', 'It then taps the\ntransfer itself'])
  lane(3.55, 'B', 'Someone who knows the PIN', 'A relative,\na colleague, a thief', ['Sees or guesses\nthe PIN', 'Holds the\nunlocked phone', 'Confirms the\ntransfer'])
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.55, y: 1.95, w: 3.03, h: 2.8, rectRadius: 0.12, fill: { color: INK }, line: { color: INK, width: 0 } })
  T(s, "WHAT TODAY'S CHECKS SEE", { x: 9.8, y: 2.1, w: 2.6, h: 0.25, fontSize: 10, bold: true, charSpacing: 2, color: MINT })
  ;['Device is trusted', 'PIN is correct', 'OTP was entered', 'Session is valid'].forEach((t, i) => dl(s, 9.8, 2.5 + i * 0.4, 0.3, JADE, 0.12, t, { w: 2.4, fontSize: 13, color: 'FFFFFF' }))
  hair(s, 9.8, 4.15, 2.55, '2C4547')
  dl(s, 9.8, 4.27, 0.3, CORAL, 0.14, 'Money leaves', { w: 2.4, fontFace: H, fontSize: 14, bold: true, color: 'FFFFFF' })
  link(s, 8.95, 9.55, 2.55, JADE, 0.06); link(s, 8.95, 9.55, 4.15, JADE, 0.06)
  s.addShape(pres.shapes.RECTANGLE, { x: 0.75, y: 5.4, w: 11.83, h: 0.8, fill: { color: MIST }, line: { color: MIST, width: 0 } })
  T(s, 'Face, fingerprint and retina scans fall back to the PIN.\nEvery check passes. None asks who is touching the screen.', { x: 0.75, y: 5.4, w: 11.83, h: 0.8, fontFace: H, fontSize: 17, bold: true, color: INK, valign: 'middle', align: 'center' })
  src(s, 'Fratantonio et al., "Cloak and Dagger: From Two Permissions to Complete Control of the UI Feedback Loop", IEEE S&P 2017. Naseri et al., "AccessiLeaks: Privacy Leaks Exposed by the Android Accessibility Service", PoPETs 2019 (72% of top finance apps exposed). Diao et al., "Kindness is a Risky Business", RAID 2019. Malwarebytes, "ToxicPanda 2.0", Aug 2026.')
  s.addNotes('Two ways in, one blind spot. A: malware with Accessibility permission taps the transfer by itself. B: a person who knows the PIN. In both cases every credential check passes, so the wallet cannot tell who is touching the screen.')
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
  T(s, 'Unsure? A short typed phrase adds signal.', { x: 8.7, y: 5.2, w: 3.9, h: 0.3, fontSize: 11.5, italic: true, color: MUTED })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.75, y: 5.75, w: 11.83, h: 0.62, rectRadius: 0.08, fill: { color: MIST }, line: { color: MIST, width: 0 } })
  T(s, [{ text: 'One risk score, not four gates in a row. ', options: { bold: true } }, { text: 'Four gates at 95% each would block nearly 1 in 5 genuine owners (1 minus 0.95 to the power of 4).' }], { x: 0.75, y: 5.75, w: 11.83, h: 0.62, fontSize: 13, align: 'center', valign: 'middle' })
  src(s, 'Chart: two participants of the public StrokePIN dataset (Yao & Wang, IEEE TDSC 2026), 5 entries each, a pair at the 75th percentile of separation; different phones, illustrative. Zheng et al., "You Are How You Touch: User Verification on Smartphones via Tapping Behaviors", IEEE ICNP 2014.')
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
  const out = [[JADE, 'allow', 'The owner sees nothing.\nThe transfer completes\nas usual.'], [AMBER, 'step_up', "Doubtful: the wallet's\nexisting face or OTP,\nor a typed phrase."], [CORAL, 'hold', 'Bot-like: transfer paused,\nuser alerted, ops reviews\nthe reasons.']]
  out.forEach(([c, h, d], i) => {
    const x = X0 + i * OW, cx = x + OW / 2
    dot(s, cx - 0.07, 4.22, c)
    T(s, h, { x, y: 4.47, w: OW, h: 0.35, fontFace: H, fontSize: 17, bold: true, align: 'center' })
    T(s, d, { x, y: 4.9, w: OW, h: 0.8, fontSize: 13, color: MUTED, align: 'center' })
  })
  T(s, [{ text: 'Enrollment is the PIN taps users already make. ', options: { bold: true } }, { text: 'The first few normal uses build the habit template, with no setup screen. Bot detection needs no enrollment.' }], { x: X0, y: 5.85, w: 8.23, h: 0.55, fontSize: 12, align: 'center' })
  src(s, 'Step-up is standard risk-based authentication: Wiefling et al., "Is This Really You? An Empirical Study on Risk-Based Authentication Applied in the Wild", IFIP SEC 2019; "More Than Just Good Passwords?", ACSAC 2020 (easier to use than 2FA). Latency: our own benchmark of 300 scoring requests on one laptop, network time excluded.')
  s.addNotes('Walk the four steps; the owner only ever types the PIN. Branches map to flows the wallet already runs.')
}

// ---- 5 What changes for the wallet
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 4, 'What changes for the wallet')
  s.addText('Stolen credentials stop being enough', { placeholder: 'title' })
  const X = [0.75, 4.15, 7.95], W = [3.25, 3.5, 4.63]
  ;[['Case', 0], ['Today: PIN, OTP, device', 1], ['With Innate underneath', 2]].forEach(([t, i]) => cap(s, t, X[i], 1.95, W[i]))
  hair(s, 0.75, 2.3, 11.83, INK)
  const rows = [
    ['Remote-control malware', 'taps the transfer by itself', 'Passes. The app, PIN and device\nare all the victim\'s.', CORAL, 'hold', 'Machine rhythm, exact key centers.\nTransfer paused, user alerted.'],
    ['Someone who knows the PIN', 'a relative, a thief', 'Passes. The PIN is correct and\nthe phone is unlocked.', AMBER, 'step_up', 'Rhythm differs from the owner.\nFace or OTP before money moves.'],
    ['The real owner', 'every normal transfer', 'Passes. Every check is right\nand nothing looks odd.', JADE, 'allow', 'Matches the owner\'s habit.\nNothing changes, no extra step.'],
  ]
  rows.forEach(([c, cs, today, col, act, what], i) => {
    const y = 2.5 + i * 1.05
    if (i) hair(s, 0.75, y - 0.12, 11.83)
    T(s, c, { x: X[0], y, w: W[0], h: 0.3, fontFace: H, fontSize: 14, bold: true, valign: 'middle' })
    T(s, cs, { x: X[0], y: y + 0.32, w: W[0], h: 0.3, fontSize: 12, color: MUTED })
    T(s, today, { x: X[1], y: y + 0.03, w: W[1], h: 0.6, fontSize: 13, color: MUTED })
    dl(s, X[2], y, 0.3, col, 0.14, act, { w: W[2] - 0.27, fontFace: H, fontSize: 14, bold: true })
    T(s, what, { x: X[2] + 0.27, y: y + 0.32, w: W[2] - 0.27, h: 0.6, fontSize: 13 })
  })
  cap(s, 'How a wallet can roll it out (proposed)', 0.75, 5.75, 8)
  const st = [['1', 'Shadow: score only, change nothing'], ['2', 'Step-up: ask face or OTP if unsure'], ['3', 'Hold: pause bot-like transfers']]
  const SW = 3.45, SG = (11.83 - 3 * SW) / 2
  st.forEach(([n, t], i) => {
    const x = 0.75 + i * (SW + SG)
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 6.05, w: SW, h: 0.4, rectRadius: 0.08, fill: { color: MIST }, line: { color: MIST, width: 0 } })
    T(s, [{ text: n + '   ', options: { bold: true, color: TEAL, fontFace: H } }, { text: t }], { x, y: 6.05, w: SW, h: 0.4, fontSize: 12.5, align: 'center', valign: 'middle' })
    if (i < 2) link(s, x + SW, x + SW + SG, 6.25)
  })
  src(s, 'Decision mix per group: our evaluation on slide 8. Step-up as standard practice: Wiefling et al., IFIP SEC 2019. The rollout order is our proposal and has not been piloted with a wallet.')
  s.addNotes('Use this as the talk track for the wallet. Before: three very different people all look identical to the wallet because every credential passes. After: Innate separates them silently underneath. Malware is held, a PIN thief is asked for face or OTP, the owner sees nothing. Rollout is staged: first shadow mode that scores every transfer and changes nothing, then step-up, then hold. It reuses the face and OTP flows the wallet already runs; the order is our proposal and has not been piloted. Numbers for each group are on slide 8.')
}

// ---- 6 Product (dark)
{
  const s = pres.addSlide({ masterName: 'DARK' }); head(s, 5, 'Product', true)
  s.addText('Live today: SDK, API, phone app, demo and ops dashboard', { placeholder: 'title' })
  const lx = 0.75, ly = 2.0, lw = 6.7, ih = (lw - 0.24) * 1103 / 2000
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx, y: ly, w: lw, h: ih + 0.24, rectRadius: 0.12, fill: { color: '0A1112' }, line: { color: '2C4547', width: 0.75 } })
  s.addImage({ path: A + 'innate-home.png', x: lx + 0.12, y: ly + 0.12, w: lw - 0.24, h: ih, altText: 'Innate website on a laptop' })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx - 0.35, y: ly + ih + 0.24, w: lw + 0.7, h: 0.15, rectRadius: 0.06, fill: { color: 'C9D3D1' }, line: { color: 'C9D3D1', width: 0 } })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.2, y: 2.0, w: 1.55, h: 1.55, rectRadius: 0.1, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF', width: 0 } })
  s.addImage({ path: A + 'qr-innate.png', x: 8.25, y: 2.05, w: 1.45, h: 1.45, altText: 'QR code for innate.odylytics.com', hyperlink: { url: 'https://' + URL } })
  T(s, URL, { x: 10.0, y: 2.15, w: 2.6, h: 0.45, fontFace: H, fontSize: 17, bold: true, color: 'FFFFFF', hyperlink: { url: 'https://' + URL } })
  T(s, 'Scan with your phone to open the live app. On a computer, the demo wallet opens instead.', { x: 10.0, y: 2.65, w: 2.55, h: 0.7, fontSize: 12, color: MUTED_D })
  const L = [['Phone app, live scoring', 'Sign up, set your rhythm, then send money.'], ['Demo wallet and story, 90 seconds', 'Static walkthrough on a computer: PIN 159357.'], ['Scoring API and ops dashboard', 'Swagger for developers, labeled reasons for analysts.']]
  L.forEach(([h, d], i) => {
    const y = 3.9 + i * 0.85
    dl(s, 8.2, y, 0.3, MINT, 0.12, h, { w: 4.1, fontSize: 14, bold: true, color: 'FFFFFF' })
    T(s, d, { x: 8.45, y: y + 0.32, w: 4.1, h: 0.3, fontSize: 12, color: MUTED_D })
  })
  T(s, '101 automated tests  ·  4-tactic bot simulator + real-phone attack tests  ·  every figure can be reproduced from the open source code', { x: 0.75, y: 6.3, w: 11, h: 0.3, fontSize: 11, color: MUTED_D })
  src(s, 'Live product at innate.odylytics.com. Automated tests: scoring server 77, bot simulator 8, phone input library 4, website 12. Source code and experiment scripts are in the submitted .zip.', true)
  s.addNotes('The phone app scores live against the API: sign up, make up a practice PIN, type it 5 to 10 times, then send money. The demo wallet and the guided story are static walkthroughs on a computer; their decisions are illustrative. Scan the QR to try the phone app.')
}

// ---- 7 AI and research basis
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 6, 'AI and research basis')
  s.addText('A silent layer between the touch screen and the wallet', { placeholder: 'title' })
  // exploded stack drawn by tools/assets/arch-stack.py; label anchors come from arch-labels.json (inches inside the image)
  const L = JSON.parse(fs.readFileSync(path.join(__dirname, 'assets', 'arch-labels.json'), 'utf8'))
  const K = 7.9 / L.size[0], OX = 0.45, OY = 1.38
  const X = (v) => OX + v * K, Y = (v) => OY + v * K
  s.addImage({ path: A + 'arch-stack.png', x: OX, y: OY, w: L.size[0] * K, h: L.size[1] * K, altText: 'Exploded view: touch screen on top, the Innate layer as a glass screen in the middle, the wallet app and money transfer below; three charts of biometric data feed the Innate layer' })
  cap(s, 'Biometric data', X(0.12), Y(0.5), 1.8)
  ;['Hold time on each key', 'Gap between taps', 'Landing spot on the key'].forEach((t, i) => T(s, t, { x: X(0.12), y: Y(L.cards[i][1] + L.card_wh[1] + 0.04), w: L.card_wh[0] * K + 0.3, h: 0.25, fontSize: 10.5, color: MUTED }))
  ;[['touch', 'Touch screen', 'PIN taps and swipes', false], ['innate', 'Innate', 'scores every transfer silently', true], ['wallet', 'Wallet app', 'PIN, OTP, face, device', false], ['core', 'Money transfer', 'the wallet\'s core system', false]].forEach(([k, h, d, hi]) => {
    const [ax, ay] = L.layers[k]
    s.addShape(pres.shapes.LINE, { x: X(ax) + 0.06, y: Y(ay), w: 0.3, h: 0, line: { color: hi ? JADE : '8AA0A3', width: 1 } })
    T(s, [{ text: h + '\n', options: { fontFace: H, bold: true, fontSize: 13, color: hi ? JADE : INK } }, { text: d, options: { fontSize: 10.5, color: MUTED } }], { x: X(ax) + 0.42, y: Y(ay) - 0.25, w: 1.6, h: 0.55 })
  })
  L.lens.forEach(([lx, ly], i) => T(s, String(i + 1), { x: X(lx) - 0.2, y: Y(ly) - 0.14, w: 0.4, h: 0.28, fontFace: H, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' }))
  // the three checks
  const RX = 8.85, RW = 3.73
  cap(s, 'Three checks inside Innate', RX, 1.45, RW)
  ;[['Human or bot?', 'A finger, or a script? Bots tap too evenly and dead-centre.', 'Touch alone spots about 60% of bots; with motion sensors 80 to 90% (BeCAPTCHA, 2021).'],
    ['The owner?', 'Does the rhythm match the owner\'s own, learned from 3 to 5 earlier PIN entries?', 'Best of 14 methods tested: 9.6% error (Killourhy & Maxion, 2009).'],
    ['A replay?', 'Is it a near copy of a session the account already has?', 'Copied rhythms fooled such systems over 70% of the time (Lovisotto et al., 2020).']].forEach(([h, d, r], i) => {
    const y = 1.85 + i * 1.2
    s.addShape(pres.shapes.OVAL, { x: RX, y: y + 0.02, w: 0.34, h: 0.34, fill: { color: JADE }, line: { color: JADE, width: 0 } })
    T(s, String(i + 1), { x: RX, y: y + 0.02, w: 0.34, h: 0.34, fontFace: H, fontSize: 13, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' })
    T(s, h, { x: RX + 0.5, y, w: RW - 0.5, h: 0.32, fontFace: H, fontSize: 15, bold: true })
    T(s, d, { x: RX + 0.5, y: y + 0.34, w: RW - 0.5, h: 0.42, fontSize: 11.5 })
    T(s, r, { x: RX + 0.5, y: y + 0.76, w: RW - 0.5, h: 0.36, fontSize: 9.5, italic: true, color: MUTED })
  })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: RX, y: 5.5, w: RW, h: 0.5, rectRadius: 0.08, fill: { color: INK }, line: { color: INK, width: 0 } })
  ;[JADE, AMBER, CORAL].forEach((c, i) => dot(s, RX + 0.22 + i * 0.2, 5.68, c, 0.14))
  T(s, 'allow  ·  step_up  ·  hold', { x: RX + 0.9, y: 5.5, w: RW - 1.0, h: 0.5, fontFace: H, fontSize: 13, bold: true, color: 'FFFFFF', valign: 'middle' })
  T(s, 'One weighted score, one plain reason per signal. No LLM sits on the decision path; Innate keeps timings and positions, never the PIN, amount or text.', { x: RX, y: 6.08, w: RW, h: 0.55, fontSize: 10, color: MUTED })
  src(s, 'Acien et al., "BeCAPTCHA: Behavioral Bot Detection using Touchscreen and Mobile Sensors", Eng. Applications of AI 2021. Killourhy & Maxion, "Comparing Anomaly-Detection Algorithms for Keystroke Dynamics", DSN 2009. Lovisotto et al., "Biometric Backdoors", IEEE EuroS&P 2020. Freeman et al., "Who Are You? A Statistical Approach to Measuring User Authenticity", NDSS 2016.')
  s.addNotes('Each check maps to a published result; the numbers shown are from those papers, not ours.')
}

// ---- 8 Evidence (doughnuts)
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 7, 'Evidence')
  s.addText('On 97 real people, owners pass; impostors get challenged', { placeholder: 'title' })
  const D = [
    ['Genuine owner\nn = 1,164', [77, 22, 1], '77%', 'passes silently', 'New recipient: 15% pass silently'],
    ['PIN-knowing impostor\nn = 2,328', [17, 82, 1], '83%', 'held or asked', 'Rules only: 89% allowed'],
    ['Naive bots: even, noisy,\nreplay within 5%', [0, 0, 100], '100%', 'held', 'Replay within 10% also 100% held'],
    ['Bot sampling the\nhuman population', [2, 63, 34], '97%', 'held or asked', 'The hardest naive bot'],
  ]
  const W = 11.83 / 4
  D.forEach(([t, v, big, sub, note], i) => {
    const x = 0.75 + i * W
    T(s, t, { x, y: 1.9, w: W, h: 0.5, fontFace: H, fontSize: 13, bold: true, align: 'center' })
    s.addChart(pres.charts.DOUGHNUT, [{ name: t, labels: ['allow', 'step_up', 'hold'], values: v }], { x: x + 0.2, y: 2.45, w: W - 0.4, h: 2.35, holeSize: 66, chartColors: [JADE, AMBER, CORAL], showLegend: false, showLabel: false, showPercent: false, showValue: false, showTitle: false, dataBorder: { pt: 1, color: 'F5FBF9' } })
    T(s, big, { x, y: 3.3, w: W, h: 0.5, fontFace: H, fontSize: 24, bold: true, align: 'center' })
    T(s, sub, { x, y: 3.78, w: W, h: 0.25, fontSize: 11, color: MUTED, align: 'center' })
    T(s, `allow ${v[0]}  ·  step_up ${v[1]}  ·  hold ${v[2]}`, { x, y: 4.9, w: W, h: 0.25, fontSize: 11, bold: true, align: 'center' })
    T(s, note, { x: x + 0.1, y: 5.2, w: W - 0.2, h: 0.4, fontSize: 11, color: MUTED, align: 'center' })
  })
  ;[[JADE, 'allow', 5.29, 0.5], [AMBER, 'step_up', 6.32, 0.68], [CORAL, 'hold', 7.52, 0.45]].forEach(([c, t, x, w]) => dl(s, x, 5.9, 0.28, c, 0.12, t, { w, fontSize: 11, color: MUTED }))
  T(s, 'Share of sessions, %. Owner sessions that are asked for more get the wallet\'s usual face or OTP, never a block.', { x: 0.75, y: 6.25, w: 11.83, h: 0.3, fontSize: 12, color: MUTED, align: 'center' })
  src(s, 'Our evaluation on the public StrokePIN dataset (Yao & Wang, IEEE TDSC 2026; DOI 10.21227/thft-4721): 97 people, models retrained on each of 5 groups of people and tested on people they had not seen; bots from our own simulator. Protocol after Georgiev et al., "Common Evaluation Pitfalls in Touch-Based Authentication Systems", AsiaCCS 2022.')
  s.addNotes('Doughnuts show the decision mix per group. Impostor: 17% pass with learned models, 89% with rules alone. Owner friction is a step-up, not a block.')
}

// ---- 9 Roadmap and limits: each known edge paired with its safety net today and what closes it
{
  const s = pres.addSlide({ masterName: 'LIGHT' }); head(s, 8, 'Limits and roadmap')
  s.addText('Where it stands, and how each gap closes', { placeholder: 'title' })
  const X = [0.75, 4.55, 8.35], W = [3.6, 3.6, 4.23]
  ;[['Known edge', 0], ['Safety net today', 1], ['What closes it', 2]].forEach(([t, i]) => cap(s, t, X[i], 1.85, W[i]))
  hair(s, 0.75, 2.2, 11.83, INK)
  const rows = [
    [CORAL, 'Bots that copy a rhythm', '27 to 89% pass', 'Naive bots and replays within\n10% were all held (slide 8).', 'Real malware sessions on phones,\nthen retrain and recalibrate.'],
    [AMBER, 'Owners get asked too', '23% of known-recipient transfers', 'The step-up is the wallet\'s own\nface or OTP, never a block.', 'Tune the decision thresholds on the wallet\'s\nown data, starting in shadow mode.'],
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
  cap(s, 'Two bets on top', 0.75, 5.75, 4)
  const bets = [['Fine-tuned Transformer', 'error rate 29% to 20%, one run'], ['Innate Challenge', 'a short typed phrase when unsure']]
  const BW = 5.8, BG = 11.83 - 2 * BW
  bets.forEach(([h, d], i) => {
    const x = 0.75 + i * (BW + BG)
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 6.05, w: BW, h: 0.4, rectRadius: 0.08, fill: { color: MIST }, line: { color: MIST, width: 0 } })
    T(s, [{ text: h + '   ', options: { bold: true, color: TEAL, fontFace: H } }, { text: d }], { x, y: 6.05, w: BW, h: 0.4, fontSize: 12.5, align: 'center', valign: 'middle' })
  })
  src(s, 'Edges: our evaluation on slide 8. Fine-tuned Transformer: Stragapede et al., "TypeFormer: Transformers for Mobile Keystroke Biometrics", 2023; our run on 30 held-out people, a single run, not in the live API. Adaptive attackers: Wang et al., "ActReal: System-Level Mobile Agents Challenge Mobile Automation Detection", arXiv 2026 (preprint); Tey et al., "I Can Be You", NDSS 2013.')
  s.addNotes('Be direct about the weak spots, and pair each with what keeps it safe today and what closes it. Bots that copy a real rhythm pass 27 to 89 percent in our test, which is why Innate steps up instead of blocking. Owners are asked for face or OTP on 23 percent of known-recipient transfers, never blocked, and the threshold is tuned on the wallet\'s own data, starting in shadow mode. The two bets on top: a fine-tuned transformer, single run and not yet in the API, and the Innate Challenge, a short typed phrase when the wallet is unsure.')
}

// ---- 10 Business impact (dark): expected loss vs friction. No footer logo; sources line kept.
{
  const s = pres.addSlide({ masterName: 'DARKCLOSE' }); head(s, 9, 'Impact', true)
  s.addText('What it is worth: less loss, priced against friction', { placeholder: 'title' })
  T(s, 'Expected loss = transfers \u00D7 fraud rate \u00D7 loss per case \u00D7 share that gets through', { x: 0.75, y: 1.5, w: 11.83, h: 0.3, fontSize: 15, color: MUTED_D })
  const K = [
    ['banknote', 'THE PRIZE', [{ text: '8 trillion+', options: { color: 'FFFFFF' } }], 'VND lost to online scams in Vietnam in 2025. Source: Ministry of Public Security.'],
    ['shield-check', 'WHAT INNATE CHANGES', [{ text: '100%', options: { color: CORAL } }, { text: ' to ', options: { color: MUTED_D, fontSize: 20 } }, { text: '17%', options: { color: MINT } }], 'of people who know the PIN get through: PIN alone vs Innate (97 people, a different phone, so an upper bound).'],
    ['clock', 'WHAT IT COSTS', [{ text: '23%', options: { color: 'FFFFFF' } }], 'of normal owner transfers are asked for more (known recipient, 97 people).'],
  ]
  const KW = 3.75, KG = (11.83 - 3 * KW) / 2
  K.forEach(([ic, lab, big, cap_], i) => {
    const x = 0.75 + i * (KW + KG), y = 2.05
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: KW, h: 2.85, rectRadius: 0.12, fill: { color: '0E2527' }, line: { color: '1F3C3E', width: 0.75 } })
    s.addImage({ path: A + 'icons/' + ic + '.png', x: x + 0.3, y: y + 0.28, w: 0.5, h: 0.5, altText: lab.toLowerCase() })
    T(s, lab, { x: x + 0.95, y: y + 0.28, w: KW - 1.2, h: 0.5, fontSize: 11, bold: true, charSpacing: 2, color: MINT, valign: 'middle' })
    T(s, big.map((r) => Object.assign({}, r, { options: Object.assign({ fontFace: H, bold: true, fontSize: 34 }, r.options) })), { x: x + 0.3, y: y + 0.95, w: KW - 0.6, h: 0.8, valign: 'middle' })
    T(s, cap_, { x: x + 0.3, y: y + 1.85, w: KW - 0.6, h: 1.05, fontSize: 13, color: 'DCE7E6' })
  })
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.75, y: 5.15, w: 11.83, h: 0.75, rectRadius: 0.12, fill: { color: '0E2527' }, line: { color: '1F3C3E', width: 0.75 } })
  T(s, 'Start in shadow mode, tune on the wallet\u2019s own data, spend friction where loss per case is highest.', { x: 1.05, y: 5.15, w: 11.23, h: 0.75, fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' })
  s.addText([{ text: 'PIN is what you know. ', options: { color: 'FFFFFF' } }, { text: 'Innate is how you are.', options: { color: MINT } }], { x: 0.75, y: 6.15, w: 11.83, h: 0.5, fontFace: H, fontSize: 20, bold: true, align: 'center', margin: 0, valign: 'middle' })
  T(s, 'Sources: VND 8 trillion+: Ministry of Public Security, 2025, as reported by Saigon Giai Phong and VnEconomy. 100% to 17% and 23%: our evaluation on slide 8 (public StrokePIN dataset, Yao & Wang, IEEE TDSC 2026), 97 people, impostor on a different phone, known recipient.', { x: 0.75, y: 6.7, w: 10.6, h: 0.5, fontSize: 9, italic: true, color: MUTED_D, valign: 'middle' })
  s.addNotes('Business case in one line: expected loss is transfers times fraud rate times loss per case times the share that gets through. Innate attacks the last factor: a PIN check alone lets every person who knows the PIN through, Innate lets 17 percent through in our test on 97 people (slide 8). That test used a different phone for the impostor, so treat 83 percent as an upper bound, and a step-up is a challenge, not a guaranteed stop. The cost is friction: about 23 percent of normal owner transfers (known recipient) are asked for more. We have no wallet fraud rate or loss per case, so we do not state a revenue figure; the wallet can plug its own numbers into the formula. The VND 8 trillion figure is national losses from all online scams (Ministry of Public Security, press reports), not only PIN theft. Strategy: shadow mode first, tune the threshold on real data, then spend step-ups where loss per case is highest. Close on the line, then point to the QR on slide 6.')
}

;(async () => { await pres.writeFile({ fileName: OUT }); await applyTheme(OUT, THEME); console.log('wrote', OUT) })()
