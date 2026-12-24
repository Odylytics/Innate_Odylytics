// Pictures of the root README, written to docs/images/: banner.png (drawn here) and four proposal figures as PNG.
// Usage, from the repo root: node tools/readme/images.js   (needs npm playwright and pdftoppm)
// Run it again after `tools/vnpt/figures.js` redraws one of the figures, so the README and the proposal show the same flow.
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'docs/images'), FIG = path.join(ROOT, 'contests/vnpt-ai-hackathon/latex/figures');
const b64 = f => fs.readFileSync(path.join(ROOT, f)).toString('base64');
const FIGURES = { door: 'login-en', vault: 'flow-en', architecture: 'arch-en', roadmap: 'roadmap-en' };
const W = 1200, H = 360;
const font = (w, f) => `@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('tools/fonts/' + f)});font-weight:${w}}`;
// Background: the "in" gesture of the brand kit (docs/brand/asset-pack/08 Backgrounds), scaled up and cropped by the frame
const GESTURE = 'M24 42V63C24 72 28.5 78 34 78C39.5 78 44 72 44 63V53C44 41 50.525 34 58.5 34C66.475 34 73 41 73 53V67C73 73.5 75.6 78 79.5 78';
const banner = `<style>${font(400, 'Manrope-Regular.ttf')}${font(700, 'Manrope-Bold.ttf')}*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;font-family:M;background:transparent}
.p{position:relative;width:${W}px;height:${H}px;border-radius:24px;overflow:hidden;background:#071A1C;color:#fff;padding:0 72px;display:flex;flex-direction:column;justify-content:center}
h1{font-size:46px;line-height:56px;letter-spacing:-1px;font-weight:700;margin-top:34px}p{font-size:23px;line-height:32px;color:#63E6BE;font-weight:700;margin-top:8px}</style>
<div class="p"><svg style="position:absolute;left:0;top:0" width="${W}" height="${H}"><path d="${GESTURE}" transform="translate(690 -218) scale(7)" fill="none" stroke="#11B88F" stroke-opacity=".22" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg><img src="data:image/svg+xml;base64,${b64('tools/assets/lockup-dark.svg')}" style="height:62px;align-self:flex-start"><h1>Your behaviour is your signature</h1><p>Silent owner verification for digital wallets</p></div>`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await p.setContent(banner); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(OUT, 'banner.png'), omitBackground: true });
  // Figures on a white card with a margin, so they stay readable in GitHub's dark theme
  for (const [name, fig] of Object.entries(FIGURES)) {
    const tmp = path.join(OUT, `_${name}`); execFileSync('pdftoppm', ['-r', '240', '-png', '-singlefile', path.join(FIG, `${fig}.pdf`), tmp]);
    const src = fs.readFileSync(`${tmp}.png`); fs.unlinkSync(`${tmp}.png`); const w = src.readUInt32BE(16) / 2, h = src.readUInt32BE(20) / 2, m = 32;
    await p.setViewportSize({ width: Math.ceil(w + 2 * m), height: Math.ceil(h + 2 * m) });
    await p.setContent(`<body style="margin:0;background:transparent"><div style="background:#fff;border-radius:16px;padding:${m}px;width:${w + 2 * m}px;height:${h + 2 * m}px;box-sizing:border-box"><img src="data:image/png;base64,${src.toString('base64')}" style="width:${w}px;display:block"></div>`);
    await p.screenshot({ path: path.join(OUT, `${name}.png`), omitBackground: true });
  }
  await b.close();
})();
