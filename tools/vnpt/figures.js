// Draws the proposal figures (vi + en) as vector PDF: OUT/footer.pdf and OUT/{cover,story,signature,cases,login,flow,ui,market,roadmap,anatomy,method,results,arch,scenes,plan}-{vi,en}.pdf. Usage: node tools/vnpt/figures.js OUT_DIR [name ...], for example only: cover footer
// Every figure is 800 px wide and printed at 170 mm, so 14 px here is about 8.5 pt on paper. Keep text at 13.5 px or more.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = path.resolve(process.argv[2] || 'fig'); fs.mkdirSync(OUT, { recursive: true }); const ONLY = process.argv.slice(3);
const b64 = f => fs.readFileSync(path.join(__dirname, '../fonts', f)).toString('base64');
// Icons: Phosphor Icons 2.1.1, duotone (MIT, tools/vnpt/icons/LICENSE)
const ic = (n, size = 22, color = '#0F4F4C') => fs.readFileSync(path.join(__dirname, 'icons', `${n}.svg`), 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" style="display:block;flex:none;color:${color}" `);
const W = 800, ink = '#071A1C', teal = '#0F4F4C', mute = '#304846', hair = '#C9D8D5';
// One meaning per colour, the same as in the tables: green = pass, amber = ask again, red = hold, blue = VNPT service
const C = { green: ['#E4F5EC', '#2E9E6B'], amber: ['#FFF3D6', '#D99A1C'], red: ['#FDE5E1', '#D9563F'], blue: ['#EAF2FD', '#5B8FD0'], plain: ['#fff', hair], soft: ['#F3F8F6', hair], dark: [teal, teal] };
const css = `@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Regular.ttf')});font-weight:400}@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Bold.ttf')});font-weight:700}
*{box-sizing:border-box;margin:0}html,body{width:${W}px}body{font-family:M;color:${ink};background:#fff;font-size:14px;line-height:1.32;text-wrap:pretty}b{font-weight:700}
.a{position:absolute}.b{position:absolute;border:1.3px solid;border-radius:7px;padding:0 11px;display:flex;flex-direction:column;justify-content:center}
.m{color:${mute};font-size:14px;text-wrap:balance}.t{display:flex;align-items:center;gap:8px;line-height:1.2}.n{position:absolute;width:22px;height:22px;border-radius:50%;background:${teal};color:#fff;font-weight:700;font-size:13px;line-height:22px;text-align:center}`;

// Absolute boxes + an SVG layer for the arrows, so every line starts and ends exactly on an edge
const box = (x, y, w, h, k, title, sub = '', o = '') => `<div class="b" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${C[k][0]};border-color:${C[k][1]};${o}">${title ? `<b>${title}</b>` : ''}${sub ? `<div class="m">${sub}</div>` : ''}</div>`;
const line = (d, o = '') => `<path d="${d}" fill="none" stroke="${teal}" stroke-width="1.6" stroke-linejoin="round" marker-end="url(#h)" ${o}/>`;
const plain = d => `<path d="${d}" fill="none" stroke="${teal}" stroke-width="1.6" stroke-linejoin="round"/>`;
const svg = (h, body) => `<svg class="a" style="left:0;top:0" width="${W}" height="${h}"><defs><marker id="h" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0.5 0.5L7.5 4L0.5 7.5z" fill="${teal}"/></marker></defs>${body}</svg>`;
// Orthogonal path with rounded corners through the given points
const route = pts => pts.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`; if (i === pts.length - 1) return `L${x} ${y}`;
  const [a, b] = pts[i - 1], [c, e] = pts[i + 1], k = Math.min(9, Math.hypot(x - a, y - b) / 2, Math.hypot(c - x, e - y) / 2);
  return `L${x - Math.sign(x - a) * k} ${y - Math.sign(y - b) * k}Q${x} ${y} ${x + Math.sign(c - x) * k} ${y + Math.sign(e - y) * k}`;
}).join('');
// Card: icon beside the title, text under both
const card = (x, y, w, h, k, icon, title, sub = '', o = '') => `<div class="b" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${C[k][0]};border-color:${C[k][1]};border-radius:7px;${o}"><div class="t">${ic(icon, 24, INK[k])}<b>${title}</b></div>${sub ? `<div class="m" style="margin-top:4px">${sub}</div>` : ''}</div>`;
const INK = { green: '#1F8A5B', amber: '#A86A00', red: '#C8452E', blue: '#2F6DB5', plain: '#0F4F4C', soft: '#0F4F4C', dark: '#fff' };
// Cards that stand in one row: titles start on the same line whatever the length of the text
const TOP = 'justify-content:flex-start;padding-top:12px';
const plus = (x, y, r = 8, c = teal, k = 2.6) => `<path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}" stroke="${c}" stroke-width="${k}" stroke-linecap="round"/>`;
const num = (x, y, n) => `<div class="n" style="left:${x - 11}px;top:${y - 11}px">${n}</div>`;
const page = (h, body) => ({ h, html: `<div style="position:relative;width:${W}px;height:${h}px">${body}</div>` });

const img = f => `data:image/${f.endsWith('svg') ? 'svg+xml' : 'png'};base64,${fs.readFileSync(path.join(__dirname, f)).toString('base64')}`;
// Title panel. Members: [photo in tools/vnpt/team or null for initials, name, role vi, role en]; the first three roles are those of the MoMo final deck
const TEAM = [['quan-a', 'Quan M. Nguyen (1)', 'Kỹ sư AI', 'AI Engineer'], ['quan-b', 'Quan M. Nguyen (2)', 'Digital Marketing', 'Digital Marketing'], ['nghia', 'Nghia T. Tran', 'Kỹ sư Fullstack', 'Fullstack Engineer'], ['son', 'Son T. Nguyen', 'UI/UX', 'UI/UX']];
function cover(t) {
  const H = 330, pale = '#B9CFCB', rule = '#2C5452', m = 0, x0 = 34, wd = W - 2 * x0; const at = (y, h, o, x) => `<div class="a" style="left:${x0}px;top:${y}px;width:${wd}px;height:${h}px;${o}">${x}</div>`;
  const sep = `<div style="width:1px;height:26px;background:${rule}"></div>`, logo = (f, h) => `<img src="${img(f)}" style="height:${h}px;display:block">`;
  let s = `<div class="a" style="inset:0 ${m}px;background:${ink};border-radius:16px"></div>`;
  s += at(28, 34, 'display:flex;align-items:center;gap:22px', logo('../assets/lockup-dark.svg', 29) + sep + logo('odylytics-dark.png', 34) + sep + logo('vnpt-ai-white.svg', 31));
  // Title = the slogan on the cover of the final deck; keep this panel to three short lines (user, 24/12)
  s += at(98, 48, 'color:#fff;font-size:35.5px;line-height:48px;letter-spacing:-.7px;white-space:nowrap', `<b>${t('Cách bạn chạm là chữ ký của bạn', 'Your behaviour is your signature')}</b>`);
  s += at(152, 26, 'color:#63E6BE;font-size:19px;line-height:26px;white-space:nowrap', `<b>${t('Lặng lẽ nhận ra chủ ví, đề xuất cho VNPT Money', 'Silent owner verification, proposed for VNPT Money')}</b>`);
  s += at(206, 20, `color:${pale};font-size:14px;line-height:20px`, t('VNPT AI Hackathon 2026, Track 1 The Dreamer, đề 01 BFSI', 'VNPT AI Hackathon 2026, Track 1 The Dreamer, brief 01 BFSI')) + at(242, 1, `background:${rule}`, '');
  s += at(260, 46, 'display:flex;justify-content:space-between', TEAM.map(([f, n, v, e]) => { const sq = 'width:46px;height:46px;flex:none;border-radius:50%;background:#CFF7EC;', name = n.replace(/ \(\d\)/, ''), pic = f ? `<img src="${img(`team/${f}.png`)}" style="${sq}">` : `<div style="${sq}color:${teal};text-align:center;line-height:46px;font-size:15px"><b>${name.split(' ').map(q => q[0]).filter((_, k, a) => !k || k === a.length - 1).join('')}</b></div>`;
    return `<div style="display:flex;align-items:center;gap:10px;color:#fff">${pic}<div style="font-size:13.5px;line-height:19px;white-space:nowrap"><b>${name}</b><br><span style="color:${pale}">${t(v, e)}</span></div></div>`; }).join(''));
  // QR of the final deck (innate.odylytics.com), dark on white so any camera reads it; innate.sty lays a link over it
  const q = 164, qx = x0 + wd - q; s += `<div class="a" style="left:${qx}px;top:24px;width:${q}px;height:${q}px;background:#fff;border-radius:14px"><img src="${img('../assets/qr-innate-round.png')}" style="width:100%;display:block"></div>`;
  s += `<div class="a" style="left:${qx}px;top:193px;width:${q}px;height:40px;text-align:center;white-space:nowrap;line-height:19px;font-size:14.5px;color:#63E6BE"><b>${t('Quét để dùng thử', 'Scan to try it')}</b><br><span style="font-size:13.5px;color:#fff">innate.odylytics.com</span></div>`;
  return page(H, s);
}

// Page foot: both logos in one grey, the Innate one a little narrower (user, 24/12), centred on one line as on the cover. Printed at 170/800 mm per px like the figures
const FOOT = { w: 209, h: 32 };
function footer() {
  const grey = '#84908F', oh = 31, ih = 20, ow = oh * 900 / 273, iw = ih * 283.5 / 68.3;
  const lockup = fs.readFileSync(path.join(__dirname, '../assets/lockup-ink.svg'), 'utf8').replace(/#071A1C|#63E6BE/g, grey);
  return `<img class="a" style="left:0;top:${(oh - ih) / 2}px;height:${ih}px;width:${iw}px" src="data:image/svg+xml;base64,${Buffer.from(lockup).toString('base64')}"><div class="a" style="left:${iw + 11}px;top:${(oh - 19) / 2}px;width:1px;height:19px;background:#C4CFCD"></div><img class="a" style="left:${iw + 23}px;top:0;height:${oh}px;width:${ow}px" src="${img('odylytics-grey.png')}">`;
}

// What Innate reads: touch offset and PIN rhythm of two real people, same PIN (E39, StrokePIN)
const SIG = JSON.parse(fs.readFileSync(path.join(__dirname, '../../research/results/e39_touch_signature.json'), 'utf8'));
function signature(t) {
  const H = 312, G = '#1F8A5B', R = '#C8452E', kw = 100, kh = 62, ky = 60, rx = 366, sc = (W - rx) / 1560; let g = '', s = '';
  const txt = (x, y, w, h, o = '') => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;line-height:18px;font-size:13.5px;${o}">${h}</div>`;
  s += txt(0, 0, 320, `<b>${t('Chạm lệch bao nhiêu so với tâm phím', 'Where the finger lands on each key')}</b>`) + txt(rx, 0, W - rx, `<b>${t('Nhịp nhập PIN: giữ phím và chuyển phím', 'PIN rhythm: time on a key, time between keys')}</b>`);
  s += txt(18, 26, 130, t('Chủ tài khoản', 'Account owner')) + txt(148, 26, 170, t('Người khác', 'Someone else')); g += `<circle cx="7" cy="35" r="4.5" fill="${G}"/><circle cx="137" cy="35" r="4.5" fill="${R}"/>`;
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach((k, i) => { const c = k === '0' ? 1 : i % 3, r = k === '0' ? 3 : Math.floor(i / 3), x = c * kw, y = ky + r * kh, cx = x + kw / 2, cy = y + kh / 2;
    g += `<rect x="${x + 2}" y="${y + 2}" width="${kw - 4}" height="${kh - 4}" rx="3" fill="#F3F8F6" stroke="${hair}"/><path d="M${cx - 5} ${cy}h10M${cx} ${cy - 5}v10" stroke="#8FA5A3" stroke-width="1.2"/>`; s += txt(x + 9, y + 6, 20, k, `color:${mute}`);
    [['b', R], ['a', G]].forEach(([p, col]) => SIG[p].offset[k].forEach(([dx, dy]) => { g += `<circle cx="${(cx + dx * kw).toFixed(1)}" cy="${(cy + dy * kh).toFixed(1)}" r="2.7" fill="${col}" fill-opacity=".72"/>`; })); });
  [['a', G, t('Chủ tài khoản', 'Account owner'), 26], ['b', R, t('Người khác, cùng mã PIN', 'Someone else, same PIN'), 172]].forEach(([p, col, n, y]) => { const d = SIG[p];
    s += txt(rx, y, W - rx, `${n}: ${t(`giữ <b>${d.hold_ms} ms</b>, chuyển <b>${d.gap_ms} ms</b>`, `<b>${d.hold_ms} ms</b> on, <b>${d.gap_ms} ms</b> between`)}`);
    d.taps.forEach((e, i) => { const yy = y + 26 + i * 20; g += `<path d="M${rx} ${yy + 14.5}H${W}" stroke="#E3ECEA"/>`; e.forEach(([a, b]) => { g += `<rect x="${(rx + a * sc).toFixed(1)}" y="${yy}" width="${((b - a) * sc).toFixed(1)}" height="14" fill="${col}"/>`; }); }); });
  return page(H, svg(H, g) + s);
}

// Three situations against the checks a bank already has
const VERDICT = { green: ['#CDEBDB', '#12603D'], amber: ['#FBE3AE', '#6F4500'], red: ['#F9CFC7', '#96281A'] };
function cases(t) {
  const g = 13, w = (W - 2 * g) / 3, X = i => i * (w + g), H = 206;
  const c = [['robot', t('Máy bị điều khiển', 'Remote control'), t('Mã độc đọc màn hình và bấm thay khách', 'Malware reads the screen and taps for the customer'), 'amber', t('Một phần', 'Partly')],
    ['user-switch', t('Người khác biết PIN', 'Stranger with PIN'), t('Cầm máy của khách và nhập đúng PIN', 'Holds the customer’s phone and enters the right PIN'), 'green', t('Có', 'Yes')],
    ['phone-call', t('Chủ bị dẫn dắt', 'Coached owner'), t('Tự chuyển tiền theo lời kẻ lừa đảo', 'Sends the money because a scammer says so'), 'red', t('Không', 'No')]];
  const at = (x, y, wd, h, o, z = '') => `<div class="a" style="left:${x}px;top:${y}px;width:${wd}px;height:${h}px;${o}">${z}</div>`;
  const tick = x => `<span style="display:flex;align-items:center;gap:6px">${ic('check-circle', 20, INK.green)}${x}</span>`;
  return page(H, c.map(([i, a, b, k, v], j) => at(X(j), 0, w, H, `border:1.4px solid #A9BFBB;border-radius:11px;background:#F7FAF9`)
    + at(X(j) + 14, 12, w - 22, 34, 'display:flex;align-items:center;gap:10px;font-size:17.5px;white-space:nowrap', `<span style="width:34px;height:34px;flex:none;border-radius:9px;background:${teal};display:flex;align-items:center;justify-content:center">${ic(i, 23, '#fff')}</span><b>${a}</b>`)
    + at(X(j) + 14, 53, w - 40, 42, `font-size:15.5px;line-height:21px;color:#23403E;text-wrap:balance`, b)
    + at(X(j) + 14, 102, w - 28, 34, `border-top:1.2px solid ${hair};display:flex;align-items:center;gap:22px;font-size:15.5px;white-space:nowrap`, tick(t('Đúng PIN', 'Right PIN')) + tick(t('Đúng máy', 'Right phone')))
    + at(X(j) + 9, 142, w - 18, 55, `border-radius:7px;background:${VERDICT[k][0]};color:${VERDICT[k][1]};text-align:center;padding-top:5px;font-size:14.5px;line-height:20px`, `${t('Khuôn mặt chặn được?', 'Would a face check stop it?')}<br><b style="font-size:19px;line-height:25px">${v}</b>`)).join(''));
}

// From one entry to a decision. Panel 3: E29 risk scores, new recipient, threshold from E36
const HIST = { own: [0, .95, 5.24, 9.28, 10.22, 10.14, 9.88, 9.11, 12.97, 9.11, 7.39, 4.98, 3.35, 1.98, 1.55, 1.37, .95, .52, .34, .34, 0, .09, .17, .09, 0, 0], imp: [0, 0, .04, .17, .26, .56, .82, 2.36, 4.51, 8.2, 8.72, 7, 6.1, 9.06, 11.6, 13.02, 10.61, 7.04, 4.21, 1.8, 1.59, 1.2, .52, .26, .3, 0] }; // % per bin of 0.025 from 0.15
function method(t) {
  const H = 306, P = [0, 262, 526], pw = [226, 226, 274]; let s = '', g = '';
  // Open columns: a rule under the title, rows parted by hairlines, no box inside a box
  const head = (i, n, x) => { g += `<path d="M${P[i]} 32H${P[i] + pw[i]}" stroke="${teal}" stroke-width="2"/>`; return `${num(P[i] + 11, 12, n)}<div class="a" style="left:${P[i] + 30}px;top:0;width:${pw[i] - 30}px;height:24px;line-height:24px;font-size:15.5px;white-space:nowrap"><b>${x}</b></div>`; };
  const row = (c, x, i) => { if (i) g += `<path d="M${x} ${36 + i * 68}H${x + 226}" stroke="${hair}" stroke-width="1.3"/>`; return `<div class="a" style="left:${x}px;top:${36 + i * 68}px;width:226px;height:68px;display:flex;align-items:center;gap:12px">${ic(c[0], 30)}<div style="white-space:nowrap"><b style="font-size:15px;line-height:21px">${c[1]}</b><div class="m" style="line-height:19px">${c[2]}</div></div></div>`; };
  s += head(0, 1, t('Một lần nhập PIN', 'One PIN entry')) + head(1, 2, t('Ba câu hỏi', 'Three questions')) + head(2, 3, t('Ngưỡng theo ngân sách', 'Threshold from the budget'));
  // 1: what one entry gives
  [['hand-tap', t('Vị trí chạm', 'Touch position'), t('Độ lệch so với tâm từng phím', 'Offset from key centre')], ['timer', t('Nhịp nhập', 'Entry rhythm'), t('Thời gian giữ và chuyển phím', 'Hold time and gap time')], ['lock-key', t('Không gửi mã PIN', 'No PIN sent'), t('Chỉ thời gian và độ lệch', 'Only times and offsets')]].forEach((c, i) => { s += row(c, P[0], i); });
  s += `<div class="a m" style="left:0;top:257px;width:226px;line-height:20px">${t('So với 3 đến 5 lần nhập mẫu của chính chủ tài khoản.', 'Compared with three to five earlier entries by the owner.')}</div>`;
  // 2: models
  [['robot', t('Người hay máy?', 'Human or machine?'), t('Độ đều của nhịp, vị trí chạm', 'Regularity, touch position')], ['user-check', t('Chủ hay người khác?', 'Owner or other?'), t('Khoảng cách tới mẫu nhịp', 'Distance to the template')], ['repeat', t('Phiên phát lại?', 'A replay?'), t('Trùng nhịp với phiên cũ', 'Repeats an old rhythm')]].forEach((c, i) => { s += row(c, P[1], i); });
  s += `<div class="a t" style="left:${P[1]}px;top:258px;width:226px;height:42px;justify-content:center;background:${teal};color:#fff;border-radius:8px"><b>${t('Một điểm cho cả phiên', 'One score per session')}</b></div>`; g += line(`M${P[1] + 113} 240V257`);
  // 3: histogram
  const hx = P[2] + 8, bw = 256 / 26, by = 240, k = 10.6, th = hx + (0.428 - 0.15) / 0.025 * bw;
  g += `<rect x="${th}" y="66" width="${hx + 256 - th}" height="${by - 66}" fill="#FFF3D6"/>`;
  const area = (v, c) => { let q = `M${hx} ${by}`; v.forEach((p, i) => { q += `V${(by - p * k).toFixed(1)}H${(hx + (i + 1) * bw).toFixed(1)}`; }); return `<path d="${q}V${by}Z" fill="${c}" fill-opacity=".5" stroke="${c}" stroke-width="1.4"/>`; };
  g += area(HIST.own, '#1F8A5B') + area(HIST.imp, '#C8452E') + `<path d="M${hx} ${by}H${hx + 256}" stroke="#8FA5A3"/><path d="M${th} 62V${by}" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  s += `<div class="a" style="left:${hx}px;top:41px;font-size:14px;color:#1F7A50"><b>${t('Chủ thật', 'Owners')}</b></div><div class="a" style="left:${th + 4}px;top:41px;width:${hx + 256 - th - 4}px;text-align:right;font-size:14px;color:#C8452E"><b>${t('Người lạ biết PIN', 'Strangers with PIN')}</b></div>`;
  s += `<div class="a m" style="left:${th - 60}px;top:${by + 3}px;width:120px;text-align:center">${t('ngưỡng', 'threshold')}</div><div class="a m" style="left:${hx}px;top:${by + 3}px">${t('thấp', 'low')}</div><div class="a m" style="left:${hx + 156}px;top:${by + 3}px;width:100px;text-align:right">${t('rủi ro cao', 'high risk')}</div>`;
  s += `<div class="a m" style="left:${hx}px;top:264px;width:264px;line-height:20px">${t('Bên phải ngưỡng là bị nghi: 15% phiên của chủ, 73% phiên của người lạ.', 'Right of the threshold is suspected: 15% of owner sessions, 73% of strangers’.')}</div>`;
  g += line(`M${P[0] + pw[0] + 6} 138H${P[1] - 7}`) + line(`M${P[1] + pw[1] + 8} 138H${P[2] - 7}`);
  return page(H, s + svg(H, g));
}

// Left: trade-off curve, E36 section 2b (new recipient). Right: bots stopped by the live rule, E36 (known recipient)
const CURVE = [[.8, 7.1], [1.8, 20.2], [2.9, 31.5], [4.8, 48.1], [6.9, 58.7], [9.8, 65.9], [12.4, 70.2], [14.8, 73.4], [17.1, 76.2], [19.8, 79.5], [25, 85], [29.9, 89.6], [34.8, 92.3], [39.7, 94.2], [44.7, 95.7], [49.6, 97]];
function results(t) {
  const H = 262, G = '#1F8A63', A = '#D99A1C', R = '#D9563F', x0 = 44, y0 = 214, X = v => x0 + v * 6.6, Y = v => y0 - v * 1.72; let g = '', s = '';
  const txt = (x, y, w, h, al = 'left') => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;text-align:${al};line-height:18px;font-size:13.5px">${h}</div>`, m = x => `<span class="m">${x}</span>`;
  s += txt(0, 0, 400, `<b>${t('Người lạ bị nghi ở bước PIN (%)', 'Strangers suspected at the PIN (%)')}</b>`) + txt(448, 0, 352, `<b>${t('Bot bị nghi ở bước PIN (%)', 'Bots suspected at the PIN (%)')}</b>`);
  [0, 25, 50, 75, 100].forEach(v => { g += `<path d="M${x0} ${Y(v)}H${X(50)}" stroke="${v ? '#E3ECEA' : '#8FA5A3'}"/>`; s += txt(0, Y(v) - 9, x0 - 8, m(v), 'right'); });
  [0, 10, 20, 30, 40, 50].forEach(v => { s += txt(X(v) - 20, y0 + 5, 40, m(v), 'center'); }); s += txt(x0, y0 + 25, 330, t('Chủ thật bị nghi nhầm (%)', 'Owners suspected by mistake (%)'), 'center');
  g += `<path d="M${X(0)} ${Y(0)}L${CURVE.map(([a, b]) => `${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join('L')}" fill="none" stroke="${G}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const dot = (a, b, c) => `<circle cx="${X(a)}" cy="${Y(b)}" r="5.5" fill="${c}" stroke="#fff" stroke-width="2"/>`;
  g += dot(4.8, 48.1, '#7C9491') + dot(14.8, 73.4, G) + dot(25, 85, G);
  s += txt(X(4.8) + 12, Y(48.1) - 4, 220, t('Ngân sách 5%: 48%', '5% budget: 48%')) + txt(X(14.8) + 12, Y(73.4) + 2, 240, `<b>${t('Ở cửa, 15%: nghi được 73%', 'At the door, 15%: 73%')}</b>`) + txt(X(25) + 10, Y(85) + 2, 190, `<b>${t('Khoản lớn, 25%: 85%', 'Large sums, 25%: 85%')}</b>`);
  const bx = 590; [[t('Bot đơn giản', 'Simple bot'), 100, G], [t('Phát lại, lệch 10%', 'Replay, 10% noise'), 100, G], [t('Phát lại, lệch 15%', 'Replay, 15% noise'), 43, A], [t('Bot biết mẫu', 'Knows the template'), 18, R]].forEach(([n, v, c], i) => { const y = 48 + i * 43, w = v * 1.65; s += txt(440, y, 140, n, 'right') + txt(bx + w + 8, y, 34, `<b>${v}</b>`); g += `<path d="M${bx} ${y}h${w - 4}q4 0 4 4v10q0 4 -4 4h${4 - w}z" fill="${c}"/>`; });
  g += `<path d="M${bx} 36V${y0}" stroke="#8FA5A3"/>`;
  return page(H, svg(H, g) + s);
}

function flow(t) {
  const X = i => 32 + i * 195, w = 183, mid = i => X(i) + w / 2, R = X(3) + w, H = 532, mx = (mid(1) + mid(2)) / 2;
  const cols = [
    ['green', 'user-check', t('Rủi ro thấp', 'Low risk'), t('Vào ví đúng cách, giao dịch quen thuộc', 'Signed in cleanly, usual transfer'), 'plain', 'lock-key', t('Mã OTP', 'OTP'), t('Như ví đang làm, Innate không thêm bước', 'As the wallet does today, no step added')],
    ['amber', 'user-switch', t('Nghi người khác', 'Someone else?'), t('Từng bị nghi ở cửa, hoặc điểm chưa đủ cho khoản lớn', 'Once suspected at the door, or too weak a score for a large sum'), 'blue', 'scan-smiley', 'VNPT eKYC', t('Khuôn mặt sống khớp ảnh đăng ký, có ghi rõ số tiền và người nhận', 'Live face against the enrolment photo; shows amount, recipient')],
    ['amber', 'phone-call', t('Nghi bị dẫn dắt', 'Being coached?'), t('Đang nghe máy, khoản lớn, người nhận mới', 'On a call, a large sum, a new recipient'), 'blue', 'chats-circle', 'VNPT SmartBot', t('Hỏi 2–3 câu như giao dịch viên, có một câu ngoài dự tính', 'Asks 2–3 questions like a teller, one of them unexpected')],
    ['red', 'robot', t('Máy bị điều khiển', 'Remote control'), t('Ứng dụng báo có điều khiển từ xa', 'The app reports remote control'), 'red', 'hand-palm', t('Tạm giữ', 'Hold'), t('Nhân viên gọi số đã đăng ký, không dùng máy đang bị nghi', 'Staff call the registered number, not the suspect phone')]];
  const lab = (y, h, s) => `<div class="a" style="left:0;top:${y}px;width:22px;height:${h}px;display:flex;align-items:center;justify-content:center;background:#EAF1EF;border-radius:3px"><b style="writing-mode:vertical-rl;transform:rotate(180deg);color:${teal};font-size:13.5px;white-space:nowrap">${s}</b></div>`;
  const pill = (cx, cy, pw, s2, k) => `<div class="a" style="left:${cx - pw / 2}px;top:${cy - 12}px;width:${pw}px;height:24px;line-height:22px;border-radius:3px;background:${C[k][0]};border:1.3px solid ${C[k][1]};text-align:center;font-size:13.5px"><b>${s2}</b></div>`;
  const y1 = 118, h1 = 104, y2 = 244, h2 = 104, yq = 370, y3 = 443, h3 = 89, wo = (R - X(0) - 12) / 2;
  let s = '', d = plain(`M${(X(0) + R) / 2} 86V102`) + line(route([[(X(0) + R) / 2, 102], [mid(0), 102], [mid(0), y1 - 1]])) + line(route([[(X(0) + R) / 2, 102], [mid(3), 102], [mid(3), y1 - 1]])) + line(`M${mid(1)} 102V${y1 - 1}`) + line(`M${mid(2)} 102V${y1 - 1}`);
  cols.forEach((c, i) => { s += card(X(i), y1, w, h1, ...c.slice(0, 4), TOP) + card(X(i), y2, w, h2, ...c.slice(4), TOP); d += line(`M${mid(i)} ${y1 + h1}V${y2 - 1}`); });
  // Both checks meet in one question, so no line crosses another
  const q = [mx - 122, mx + 122];
  d += line(`M${mid(1)} ${y2 + h2}V${yq - 1}`) + line(`M${mid(2)} ${y2 + h2}V${yq - 1}`) + line(`M${mid(0)} ${y2 + h2}V${y3 - 1}`) + line(`M${mid(3)} ${y2 + h2}V${y3 - 1}`);
  d += line(route([[q[0], yq + 19], [mid(0) + 100, yq + 19], [mid(0) + 100, y3 - 1]])) + line(route([[q[1], yq + 19], [mid(3) - 100, yq + 19], [mid(3) - 100, y3 - 1]]));
  s += `<div class="a" style="left:${q[0]}px;top:${yq}px;width:244px;height:38px;border-radius:8px;background:#fff;border:1.6px solid ${teal};display:flex;align-items:center;justify-content:center;gap:7px"><b>${t('Kết quả kiểm tra có ổn không?', 'Does the check come out fine?')}</b></div>`;
  s += card(X(0), y3, wo, h3, 'green', 'paper-plane-tilt', t('Tiền được chuyển', 'The transfer goes through'), t('VNPT Money ra quyết định cuối cùng và thực hiện lệnh; Innate chỉ khuyến nghị', 'VNPT Money makes the final decision and executes it; Innate only recommends'));
  s += card(X(0) + wo + 12, y3, wo, h3, 'red', 'headset', t('Tạm giữ, nhân viên quyết định', 'On hold, a fraud officer decides'), t('Nhận hồ sơ có nguyên nhân, bằng chứng, quy trình. Kết luận thành nhãn để hiệu chỉnh mô hình', 'Receives the cause, evidence and procedure. The verdict becomes a label for recalibration'));
  // What the vault knows: the score from the door plus the context. No PIN is asked again
  const cx = (X(0) + R) / 2, hw = (R - X(0)) / 2 - 1, half = (l, i, a, b2, o) => `<div class="a" style="left:${l}px;top:0;width:${hw}px;height:86px;display:flex;align-items:center;gap:12px;padding:0 24px;color:#fff;${o}">${ic(i, 30, '#fff')}<div style="white-space:nowrap"><b style="font-size:16.5px;line-height:23px">${a}</b><div style="font-size:14px;line-height:19px">${b2}</div></div></div>`;
  const bar = half(X(0), 'hand-tap', t('Điểm ở cửa', 'The score from the door'), t('Lần nhập PIN khi đăng nhập, không hỏi lại', 'The PIN entry at sign-in, not asked again'), `background:${teal};border-radius:12px 0 0 12px`) + half(cx + 1, 'receipt', t('Bối cảnh do ứng dụng gửi', 'Context sent by the app'), t('Người nhận, số tiền, cuộc gọi, điều khiển từ xa', 'Recipient, amount, call, remote control'), `background:#1C6B63;border-radius:0 12px 12px 0`)
    + `<svg class="a" style="left:${cx - 17}px;top:26px" width="34" height="34"><circle cx="17" cy="17" r="17" fill="#fff"/>${plus(17, 17, 7.5, teal, 2.8)}</svg>`;
  return page(H, svg(H, d) + bar + s + pill(mid(0) + 100, yq + 46, 62, t('Ổn', 'Yes'), 'green') + pill(mid(3) - 100, yq + 46, 86, t('Đáng ngờ', 'No'), 'red')
    + lab(y1, h1, t('Dấu hiệu', 'Signs')) + lab(y2, h2, t('Kiểm tra', 'Check')) + lab(y3, h3, t('Kết quả', 'Outcome')));
}

// Three columns; the top and the bottom row share the same edges
function arch(t) {
  const L = [0, 196], M = [232, 336], N = [604, 196], T = 404, Y = 472, B = 118, H = Y + B; let d = '', s = '';
  const zone = ([x, w], y, h, k, icon, title) => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:1.5px solid ${C[k][1]};background:${C[k][0]};border-radius:8px"></div><div class="a t" style="left:${x + 14}px;top:${y + 11}px;width:${w - 28}px;height:26px;color:${teal};font-size:14.5px">${ic(icon, 26, INK[k])}<b>${title}</b></div>`;
  const foot = ([x, w], tx) => `<div class="a m" style="left:${x + 14}px;top:${Y + 44}px;width:${w - 28}px;text-wrap:balance">${tx}</div>`;
  s += zone(L, 0, T, 'soft', 'device-mobile', t('Ứng dụng ví', 'Wallet app'));
  [['fingerprint', 'Innate SDK', t('Thời điểm chạm và độ lệch, lúc đăng nhập', 'Touch timing and offset, at sign-in')], ['receipt', t('Bối cảnh', 'Context'), t('Người nhận, số tiền, cuộc gọi, lúc chuyển tiền', 'Recipient, amount, call, at the transfer')], ['identification-card', t('Màn xác minh', 'Verification'), t('Ô trả lời, khuôn mặt, câu hỏi của trợ lý', 'Answer box, face check, questions')]].forEach((c, i) => { s += card(12, 50 + i * 117, 172, 108, 'plain', ...c, TOP); });
  s += zone(M, 0, T, 'green', 'shield-check', t('Lõi Innate, đội tự xây', 'Innate core, built by the team'));
  [['robot', t('Người / máy', 'Human / bot'), 'LightGBM'], ['user-check', t('Chủ / người lạ', 'Owner / other'), 'LightGBM'], ['repeat', t('Phát lại', 'Replay'), t('So khớp nhịp', 'Rhythm matching')], ['receipt', t('Bối cảnh', 'Context'), t('Luật tường minh', 'Explicit rules')]].forEach((c, i) => { s += card(M[0] + 12 + (i % 2) * 160, 50 + (i >> 1) * 72, 152, 64, 'plain', c[0], c[1], c[2], 'padding:0 9px'); });
  s += card(M[0] + 12, 210, 312, 82, 'plain', 'gauge', t('Ngân sách làm phiền', 'Friction budget'), t('Ngưỡng ở cửa 15%, ở két 25% cho khoản lớn tới người mới', 'Door 15%; vault 25% for a large sum to a new recipient'));
  s += card(M[0] + 12, 310, 312, 82, 'plain', 'signpost', t('Bộ chọn nguyên nhân', 'Cause router'), t('Ghép điểm của phiên với bối cảnh, rồi chọn một cách kiểm tra', 'Joins the session score to the context and picks one check'));
  d += line('M400 186V209') + line('M400 292V309');
  s += zone(N, 0, T, 'blue', 'brain', t('VNPT AI, qua API', 'VNPT AI, over APIs'));
  [['scan-smiley', 'eKYC', t('Khuôn mặt sống, so khớp ảnh đăng ký', 'Live face, match with enrolment photo')], ['chats-circle', 'SmartBot', t('Hỏi khách ở cửa và ở két, tra quy trình', 'Asks at door and vault, finds procedures')], ['speaker-high', 'SmartVoice', t('Đọc câu hỏi khi khách bấm nút loa', 'Reads questions when the speaker is tapped')], ['megaphone', 'vnSocial', t('Mở rộng: theo dõi kịch bản lừa đảo mới', 'Extension: follows new scam scripts')]].forEach((c, i) => { s += card(616, 50 + i * 87, 172, 81, 'plain', c[0], c[1], c[2], i === 3 ? 'border-style:dashed' : ''); });
  s += abs(48, (T + Y) / 2 - 10, 90, 20, `line-height:20px;white-space:nowrap`, `<span class="m">${t('quyết định', 'decision')}</span>`);
  s += zone(L, Y, B, 'plain', 'bank', t('Ngân hàng', 'The bank')) + foot(L, t('Giữ quyền quyết định cuối, thực hiện lệnh, gửi thêm điểm từ SIMO nếu có', 'Keep the final decision, execute transfers, add SIMO scores if any'));
  s += zone(M, Y, B, 'plain', 'headset', t('Nhân viên chống gian lận', 'Fraud officers')) + foot(M, t('Nhận hàng đợi hồ sơ gồm nguyên nhân, dòng thời gian, kết quả kiểm tra; liên hệ khách, kết luận và gán nhãn', 'Work through a case queue with the cause, timeline and check results; contact the customer, conclude and label'));
  s += zone(N, Y, B, 'plain', 'notebook', t('Nhật ký và nhãn', 'Audit log, labels')) + foot(N, t('Ghi mọi bước để kiểm toán; nhãn giúp hiệu chỉnh ngưỡng và mô hình', 'Log every step for audit; labels recalibrate thresholds and models'));
  const g = (T + Y) / 2;
  d += line('M196 202H231') + line('M569 202H603', 'marker-start="url(#h)"');
  d += line(route([[290, T], [290, g], [150, g], [150, Y - 1]])) + line(`M40 ${Y}V${T + 1}`) + line(`M400 ${T}V${Y - 1}`) + line(`M568 ${Y + B / 2}H603`);
  d += line(route([[700, Y], [700, g], [510, g], [510, T + 1]]), 'stroke-dasharray="5 4"');
  return page(H, s + svg(H, d) + num(214, 180, 1) + num(544, 24, 2) + num(586, 180, 3) + num(214, g, 4) + num(400, g, 5) + num(605, g, 6));
}

function ui(t) {
  const bub = (x, me) => `<div style="max-width:90%;width:fit-content;${me ? 'margin-left:auto;background:#0F4F4C;color:#fff' : 'background:#EDF4F2'};border-radius:11px;padding:7px 10px;font-size:13.5px;margin-top:8px">${x}</div>`;
  const head = (i, h) => `<div class="t" style="font-size:15.5px">${ic(i, 24)}<b>${h}</b></div>`;
  const phone = (x, i, h, body, foot = '') => `<div class="a" style="left:${x}px;top:0;width:236px;height:496px;border:6px solid ${ink};border-radius:28px;padding:16px 13px 14px;display:flex;flex-direction:column">${head(i, h)}${body}<div style="margin-top:auto">${foot}</div></div>`;
  const btn = (x, p) => `<div style="text-align:center;border-radius:5px;padding:8px 4px;font-weight:700;font-size:13.5px;margin-top:8px;${p ? `background:${teal};color:#fff;border:1.5px solid ${teal}` : `border:1.5px solid ${teal};color:${teal}`}">${x}</div>`;
  const key = (w0, z = '') => `<i style="width:${w0}px;height:24px;border-radius:4px;background:#fff;display:block;font:13px/24px M;text-align:center">${z}</i>`, row = (n, z = '') => `<div style="display:flex;gap:4px;justify-content:center">${z}${n.split('').map(k => key(15.4, k)).join('')}${z}</div>`;
  const board = `<div style="background:#DDE7E4;border-radius:8px;padding:7px 3px;display:grid;gap:5px">${row('qwertyuiop')}${row('asdfghjkl')}${row('zxcvbnm', key(24))}<div style="display:flex;gap:4px;justify-content:center">${key(34)}${key(104)}${key(42)}</div></div>`;
  const copy = `${bub(t('Tôi là trợ lý AI. Để vào ví, bạn trả lời giúp tôi câu hỏi bạn đã chọn:', 'I am an AI assistant. To open the wallet, please answer the question you chose:'))}<div style="margin-top:8px;padding:9px 11px;border-left:3px solid ${teal};background:#F3F8F6;font-size:16px;line-height:22px"><b>${t('Món bạn hay nấu cuối tuần?', 'What do you like to cook at weekends?')}</b></div><div style="margin-top:10px;border:1.6px solid ${teal};border-radius:6px;padding:8px 10px;font-size:15px;white-space:nowrap">${t('canh chua cá lóc nấ', 'sour fish soup wi')}<i style="display:inline-block;width:1.6px;height:17px;background:${teal};vertical-align:-3px;margin-left:1px"></i></div><div class="m" style="margin:8px 0 10px;font-size:13.5px">${t('Không dán, không cần nhanh. Cứ gõ như mọi ngày.', 'No pasting, no hurry. Type as you always do.')}</div>`;
  const li = (a, b) => `<div style="display:grid;grid-template-columns:92px 1fr;gap:10px;border-top:1px solid ${hair};padding:7px 0;font-size:13.5px"><span class="m">${a}</span><b>${b}</b></div>`;
  return page(496, phone(0, 'lock-key', t('Đăng nhập', 'Sign in'), copy, board + btn(t('Gặp nhân viên', 'Talk to a person')))
    + phone(248, 'chats-circle', t('Trợ lý AI ngân hàng', 'Bank AI assistant'), `${bub(t('Tôi là trợ lý AI. Xin hỏi nhanh 2 câu trước khi chuyển 48 triệu cho người nhận mới. Bạn chuyển để làm gì?', 'I am an AI assistant. Two quick questions about this 48 million transfer. What is it for?'))}${bub(t('Cho con làm nhà', 'My son’s new house'), 1)}${bub(t('Số tài khoản này con bạn gửi, hay có người đọc qua điện thoại?', 'Did your son send this account number, or did someone read it on the phone?'))}${bub(t('Anh công an đọc cho tôi', 'The police read it to me'), 1)}${bub(t('Công an không yêu cầu chuyển tiền để điều tra. Hãy gác máy. Giao dịch đang được giữ lại.', 'Police never ask for a transfer. Please hang up. Your money is on hold.'))}`, btn(t('Gặp nhân viên', 'Talk to a person')))
    + `<div class="a" style="left:496px;top:0;width:304px;height:496px;border:1.3px solid ${hair};border-radius:8px;padding:21px 16px 19px;display:flex;flex-direction:column">${head('headset', t('Hồ sơ cho nhân viên', 'Case file for staff'))}<div style="display:flex;gap:6px;margin:8px 0 10px;font-size:13.5px"><b style="background:${C.red[0]};border-radius:3px;padding:2px 8px">${t('Ưu tiên cao', 'High priority')}</b><b style="background:${C.amber[0]};border-radius:3px;padding:2px 8px">${t('Đang tạm giữ', 'On hold')}</b></div>
  ${li(t('Nguyên nhân', 'Cause'), t('Nghi bị dẫn dắt', 'Possibly coached'))}${li(t('Đăng nhập', 'Sign-in'), t('Đúng nhịp của chủ', 'Matches the owner'))}${li(t('Bối cảnh', 'Context'), t('Người nhận mới, đang có cuộc gọi', 'New recipient, on a call'))}${li(t('Kịch bản', 'Script'), t('Giả danh công an', 'Police impersonation'))}${li(t('Câu trả lời', 'Answers'), t('Nói là cho con, nhưng người lạ đọc số tài khoản', 'For a son, but a stranger gave the number'))}
  <div style="background:${C.blue[0]};border-radius:5px;padding:10px 12px;font-size:13.5px;margin-top:6px"><b>SmartBot, ${t('quy trình mẫu mục 4.2', 'sample procedure 4.2')}</b><br>${t('Gọi khách qua số đã đăng ký. Không nhắc nội dung nghi ngờ khi khách còn giữ máy với người khác.', 'Call the registered number. Do not mention the suspicion while the customer is on another call.')}</div>
  <div style="margin-top:auto">${btn(t('Gọi khách', 'Call the customer'), 1)}<div style="display:flex;gap:8px"><div style="flex:1">${btn(t('Cho chuyển', 'Release'))}</div><div style="flex:1">${btn(t('Giữ tiếp', 'Keep hold'))}</div></div></div></div>`);
}

const abs = (x, y, w, h, o, z = '') => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${o}">${z}</div>`;
const RED = '#C8452E', body2 = 'font-size:14.5px;line-height:19px;color:#23403E;text-wrap:balance';
// Icon in a ring, sitting on a time line
const node = (x, y, i, c = teal, solid = false) => abs(x, y, 40, 40, `border-radius:50%;border:2px solid ${c};background:${solid ? c : '#fff'};display:flex;align-items:center;justify-content:center`, ic(i, 23, solid ? '#fff' : c));

// The opening case as one line in time, then the little the app could see
function story(t) {
  const H = 184, X = [0, 200, 400, 600], c = [['moon-stars', t('Chủ ví ngủ', 'The owner sleeps'), t('Đêm 6, rạng sáng 7/6/2025, tại TP.HCM', 'Night of 6–7 June 2025, Ho Chi Minh City')],
    ['device-mobile', t('Mở được máy', 'Phone unlocked'), t('Người khác thử ngày sinh của chủ, và đúng', 'Someone else tries his birthday, and it works')],
    ['wallet', t('Mở được ví', 'Wallet opened'), t('Mật khẩu ví cũng là ngày sinh đó', 'The wallet password is the same birthday')],
    ['money-wavy', t('Mất 31,73 triệu', '31.73 million lost'), t('Mười lần chuyển tiền trong 58 phút', 'Ten transfers in 58 minutes')]];
  const g = `<path d="M100 20H700" stroke="${teal}" stroke-width="2"/><path d="M500 20H700" stroke="${RED}" stroke-width="2"/><path d="M0 136H800" stroke="${hair}" stroke-width="1.3"/>`;
  let s = c.map(([i, a, b], j) => node(X[j] + 80, 0, i, j === 3 ? RED : teal, j === 3) + abs(X[j] + 6, 52, 188, 80, 'text-align:center;text-wrap:balance', `<b style="font-size:18px;line-height:24px;white-space:nowrap${j === 3 ? `;color:${RED}` : ''}">${a}</b><div style="${body2};margin-top:2px">${b}</div>`)).join('');
  const it = (x, i, k, z, b) => abs(x, 150, 200, 28, `display:flex;align-items:center;justify-content:center;gap:8px;font-size:15.5px;white-space:nowrap;color:${b ? k : ink}`, `${i ? ic(i, 22, k) : ''}${b ? `<b>${z}</b>` : z}`);
  s += it(0, '', ink, `<b>${t('Ứng dụng nhìn thấy', 'What the app sees')}</b>`) + it(200, 'check-circle', '#1F8A5B', t('Đúng điện thoại', 'Right phone')) + it(400, 'check-circle', '#1F8A5B', t('Đúng mật khẩu', 'Right password')) + it(600, 'user-switch', RED, t('Còn ai đang nhập?', 'But who is typing?'), 1);
  return page(H, svg(H, g) + s);
}

// Sign-in: three failed face scans, the app falls back to the PIN, Innate scores that entry
function login(t) {
  // The door. Top: face scan, three failures, PIN, Innate. Below: three findings; the middle one splits after the extra question
  const H = 372, m = 22, yb = 88, y1 = 106, h1 = 84, y2 = 232, h2 = 66, y3 = 336, Xi = 548;
  const G = [0, 196], A = [212, 356], R = [584, 216], cG = 128, cA = A[0] + A[1] / 2, cR = R[0] + R[1] / 2, hw = (A[1] - 12) / 2, cy = A[0] + hw / 2, cn = A[0] + hw + 12 + hw / 2;
  const say = (x, w, a, b) => abs(x, 0, w, 60, '', `<b style="font-size:17px;line-height:23px;white-space:nowrap">${a}</b><div style="${body2}">${b}</div>`);
  // Each arrow keeps the same gap to the end of the text (measured per language) and to the next circle
  const gap = 11, f0 = t(181, 155) + gap, p0 = t(474, 477) + gap, f1 = 330 - gap, xm = (f0 + f1 - 6) / 2;
  let g = line(`M${f0} ${m}H${f1}`) + line(`M${p0} ${m}H${Xi - gap}`) + line(`M20 42V${y1 - 1}`);
  g += [xm - 32, xm, xm + 32].map(x => `<circle cx="${x}" cy="${m}" r="11" fill="#fff" stroke="${RED}" stroke-width="2"/><path d="M${x - 4} ${m - 4}l8 8M${x + 4} ${m - 4}l-8 8" stroke="${RED}" stroke-width="2.2" stroke-linecap="round"/>`).join('');
  g += plain(`M${Xi + 20} 42V${yb}`) + line(route([[Xi + 20, yb], [cG, yb], [cG, y1 - 1]])) + line(`M${cA} ${yb}V${y1 - 1}`) + line(route([[Xi + 20, yb], [cR, yb], [cR, y1 - 1]]));
  const ym = (y1 + h1 + y2) / 2;
  g += plain(`M${cA} ${y1 + h1}V${ym}`) + line(route([[cA, ym], [cy, ym], [cy, y2 - 1]])) + line(route([[cA, ym], [cn, ym], [cn, y2 - 1]]));
  g += line(`M98 ${y1 + h1}V${y3 - 1}`) + line(`M${cy} ${y2 + h2}V${y3 - 1}`);
  let s = node(0, 2, 'scan-smiley') + node(330, 2, 'lock-key') + node(Xi, 2, 'hand-tap', teal, true);
  s += say(50, 140, t('Quét khuôn mặt', 'Face scan'), t('Khớp thì vào ngay', 'A match goes in')) + say(380, 112, t('Nhập PIN', 'PIN'), t('Ai đang nhập?', 'Who is typing?')) + say(Xi + 50, 202, t('Innate chấm một lần', 'Innate scores once'), t('Nhịp và vị trí chạm có giống chủ?', 'Do rhythm and touch match?'));
  s += abs(xm - 62, 38, 124, 20, `text-align:center;font-size:14.5px;line-height:20px;white-space:nowrap;color:${RED}`, `<b>${t('3 lần không khớp', '3 failed scans')}</b>`);
  s += card(G[0], y1, G[1], h1, 'green', 'user-check', t('Đúng chủ', 'The owner'), t('Vào ví như thường', 'The app opens as usual'), TOP);
  s += card(A[0], y1, A[1], h1, 'amber', 'user-switch', t('Nghi người khác: VNPT SmartBot hỏi', 'Someone else? VNPT SmartBot asks'), t('Câu khách tự chọn, xét đáp án và nhịp gõ. Chưa chắc thì chép thêm một câu', 'A self-chosen question; answer and rhythm count. If unsure, a sentence to copy'), TOP);
  s += card(R[0], y1, R[1], h1, 'red', 'robot', t('Nghi là bot', 'A machine?'), t('Dừng, xác minh qua kênh khác', 'Stopped, checked on another channel'), TOP);
  s += card(A[0], y2, hw, h2, 'green', 'check-circle', t('Khớp', 'A match'), t('Vào, ghi “từng bị nghi”', 'In, “once suspected”'), TOP);
  s += card(A[0] + hw + 12, y2, hw, h2, 'red', 'headset', t('Không khớp', 'No match'), t('Gặp nhân viên', 'Meets a person'), TOP);
  s += abs(0, y3, A[0] + hw, 36, `background:${teal};color:#fff;border-radius:9px;display:flex;align-items:center;justify-content:center;gap:9px;font-size:15px;white-space:nowrap`, `${ic('lock-key', 21, '#fff')}<b>${t('Vào ví, điểm đi theo phiên tới lúc chuyển tiền', 'In: the score travels with the session')}</b>`);
  return page(H, svg(H, g) + s);
}

// One real entry of 112233 (first entry of person a in Figure 1): where the 24 numbers come from
function anatomy(t) {
  const e = SIG.a.taps[0], H = 244, x0 = 2, sc = 512 / e[5][1], y = 72, X = v => x0 + v * sc, G = '#1F8A63'; let g = '', s = '';
  const tx = (x, yy, wd, z, o = '') => abs(x - wd / 2, yy, wd, 18, `text-align:center;line-height:18px;font-size:13.5px;white-space:nowrap;${o}`, z);
  s += abs(0, 0, 520, 20, 'font-size:15px', `<b>${t('Nhịp của một lần nhập (mili giây)', 'Rhythm of one entry (milliseconds)')}</b>`) + abs(574, 0, 226, 20, 'font-size:15px', `<b>${t('Vị trí của một lần chạm', 'Position of one tap')}</b>`);
  e.forEach(([a, b], i) => { g += `<rect x="${X(a)}" y="${y}" width="${(b - a) * sc}" height="40" rx="4" fill="${G}"/>`; s += tx((X(a) + X(b)) / 2, y - 24, 40, `<b style="color:${INK.green}">${b - a}</b>`);
    if (i < 5) { const p = X(b) + 3, q = X(e[i + 1][0]) - 3; g += `<path d="M${p} ${y + 20}H${q}" stroke="#7C9491" stroke-width="1.5" stroke-dasharray="3 3"/>`; s += tx((p + q) / 2, y + 46, 50, `<span class="m">${e[i + 1][0] - b}</span>`); } });
  s += e.map(([a, b], i) => tx((X(a) + X(b)) / 2, y + 11, 14, `<b style="color:#fff">${'112233'[i]}</b>`)).join('');
  // Enlarged key, real offset of the same person on key 1
  const kx = 574, ky = 30, kw = 226, kh = 112, cx = kx + kw / 2, cy = ky + kh / 2, o = SIG.a.offset['1'][9], px = cx + o[0] * kw, py = cy + o[1] * kh;
  g += `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" rx="10" fill="#F3F8F6" stroke="#A9BFBB" stroke-width="1.4"/><path d="M${cx - 8} ${cy}H${cx + 8}M${cx} ${cy - 8}V${cy + 8}" stroke="${teal}" stroke-width="2"/><path d="M${cx} ${cy}H${px}V${py}" fill="none" stroke="#C8452E" stroke-width="1.8" stroke-dasharray="4 3"/><circle cx="${px}" cy="${py}" r="7" fill="${G}"/>`;
  s += abs(kx + 12, ky + 7, 20, 22, 'font-size:17px', '<b>1</b>') + abs(cx + 14, cy - 10, 90, 20, '', `<span class="m">${t('tâm phím', 'key centre')}</span>`) + abs(px + 12, py + 3, 80, 20, '', `<span class="m">${t('điểm chạm', 'the tap')}</span>`);
  const Y = 180, step = 168, mid = i => 64 + i * step, my = Y + 18, lab = [['6', t('lần giữ phím', 'hold times')], ['5', t('lần chuyển phím', 'gaps')], ['12', t('độ lệch', 'offsets')], ['1', t('tổng thời gian', 'total time')], ['24', t('con số', 'numbers')]];
  g += `<path d="M0 ${Y - 16}H800" stroke="${hair}" stroke-width="1.3"/>` + [0, 1, 2].map(i => plus(mid(i) + step / 2, my, 9, '#4F6B68', 2.8)).join('') + `<path d="M${mid(3) + step / 2 - 9} ${my - 4.5}h18M${mid(3) + step / 2 - 9} ${my + 4.5}h18" stroke="#4F6B68" stroke-width="2.8" stroke-linecap="round"/>`;
  s += lab.map(([v, a], i) => abs(mid(i) - 64, Y, 128, 62, `text-align:center;${i === 4 ? `color:${INK.green}` : ''}`, `<b style="display:block;font-size:32px;line-height:36px">${v}</b><div style="font-size:15px;line-height:22px;white-space:nowrap">${a}</div>`)).join('');
  return page(H, svg(H, g) + s);
}

// Nested circles, not to scale. Every ring is read straight across to its line of numbers
function market(t) {
  const H = 252, cx = 126, rh = 84, x0 = 318, dec = v => t(v.replace('.', ','), v);
  const c = [['TAM', t('Mọi tài khoản và ví', 'All accounts and wallets'), '308.6', '617', 126, 126, '#D5E7E1', ink, 40], ['SAM', t('Ví và Mobile Money', 'Wallets and Mobile Money'), '41.2', '82', 86, 163, '#2A8F66', '#fff', 108], ['SOM', t('Ba đơn vị trong ba năm', 'Three institutions, three years'), '3', '6', 41, 205, teal, '#fff', 206]];
  let g = '', d = '', s = '';
  c.forEach(([a, b, n, v, r, cy, fill, fg, ly], i) => {
    const my = i * rh + rh / 2, edge = cx + Math.sqrt(r * r - (my - cy) ** 2);
    g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>` + (i ? `<path d="M${x0} ${i * rh}H800" stroke="${hair}" stroke-width="1.3"/>` : '');
    d += `<path d="M${edge} ${my}H${x0 - 14}" stroke="${ink}" stroke-width="1.2"/><circle cx="${edge}" cy="${my}" r="3.6" fill="${ink}"/>`;
    s += abs(cx - 40, ly - 13, 80, 26, `text-align:center;line-height:26px;font-size:19px;color:${fg}`, `<b>${a}</b>`)
      + abs(x0, my - 24, 330, 48, 'white-space:nowrap', `<b style="font-size:17px;line-height:24px">${b}</b><div style="font-size:15px;line-height:23px;color:#23403E">${dec(n)} ${t('triệu tài khoản × 2.000 đồng', 'million accounts × 2,000 VND')}</div>`)
      + abs(660, my - 25, 140, 50, 'text-align:right;white-space:nowrap', `<b style="font-size:29px;line-height:31px;color:${teal}">${v}</b><div class="m" style="line-height:18px">${t('tỷ đồng mỗi năm', 'billion VND a year')}</div>`);
  });
  return page(H, svg(H, g + d) + s);
}

// One line, four stops; what must be true before going on stands under each
function roadmap(t) {
  const H = 190, w = 200, c = [['eye', t('Chạy ngầm', 'Silent run'), t('Chấm điểm tại một ví, không can thiệp', 'Score sign-ins at one wallet, change nothing'), t('Tỷ lệ nghi nhầm sát với ngân sách', 'False suspicion stays close to the budget')],
    ['lock-key', t('Ở cửa', 'The door'), t('Hỏi thêm khi lần nhập PIN bị nghi', 'Extra question when the PIN entry is suspected'), t('Nghi được hơn 46% người lạ khi khác ngày', 'Over 46% of strangers suspected on another day')],
    ['chats-circle', t('Ở két', 'The vault'), t('eKYC và SmartBot trước khi trừ tiền', 'eKYC and SmartBot before the money leaves'), t('Thêm 20 điểm % số người bị dẫn dắt dừng lại', '20 points more coached people stop')],
    ['bank', t('Mở rộng', 'Expansion'), t('Bán kèm VNPT eKYC cho đơn vị khác', 'Sold with VNPT eKYC to other institutions'), t('Khách hàng gia hạn sau năm đầu', 'Clients renew after the first year')]];
  const s = c.map(([i, a, b, f], j) => node(j * w + 80, 0, i) + abs(j * w + 4, 52, w - 8, 62, 'text-align:center;text-wrap:balance', `<b style="font-size:17px;line-height:23px">${j + 1}. ${a}</b><div style="${body2}">${b}</div>`) + abs(j * w + 4, 128, w - 8, 62, 'text-align:center;text-wrap:balance', `<b style="color:${INK.green};font-size:14px;line-height:19px">${j < 3 ? t('Đi tiếp khi', 'Go on when') : t('Thành công khi', 'Success when')}</b><div style="${body2}">${f}</div>`)).join('');
  return page(H, svg(H, line('M100 20H794') + `<path d="M0 120H800" stroke="${hair}" stroke-width="1.3"/>`) + s);
}

// Five days on a calendar strip; the two days with real people are shaded
function plan(t) {
  const H = 134, w = 160, c = [['29/12', t('Nối eKYC', 'Connect eKYC'), t('Nhận khóa API, thử với ảnh thật của đội', 'Get the keys, test with our own photos')], ['30/12', t('Nối SmartBot', 'Add SmartBot'), t('Hội thoại, trợ lý; phỏng vấn đầu tiên', 'Dialogue, assistant; first interviews')], ['31/12', t('Thử buổi 1', 'Test day 1'), t('Nhập mẫu và đóng vai', 'Enrol and play the roles')], ['01/01', t('Thử buổi 2', 'Test day 2'), t('Nhập lại cùng máy, chỉnh lại ngưỡng', 'Same phone again, recalibrate')], ['02/01', t('Nộp bài', 'Hand in'), t('Mô tả Việt và Anh, kiểm tra bản demo', 'Two languages, final demo check')]];
  const g = `<rect x="${2 * w + 2}" y="0" width="${2 * w - 4}" height="${H}" rx="8" fill="#E4F3EC"/><path d="M0 44H800" stroke="${teal}" stroke-width="2"/>` + c.map((_, i) => `<circle cx="${i * w + 80}" cy="44" r="5.5" fill="#fff" stroke="${teal}" stroke-width="2.4"/>`).join('');
  return page(H, svg(H, g) + c.map(([d, a, b], i) => abs(i * w + 7, 7, 146, 28, `text-align:center;font-size:19px;line-height:28px;color:${teal}`, `<b>${d}</b>`) + abs(i * w + 7, 58, 146, 90, 'text-align:center;text-wrap:balance', `<b style="font-size:16px;line-height:22px;white-space:nowrap">${a}</b><div style="${body2}">${b}</div>`)).join(''));
}

// The four demonstration scenes: the password is right every time, the rest differs
function scenes(t) {
  const rh = 58, y0 = 30, H = y0 + 4 * rh, X = [0, 178, 410, 636];
  const head = [t('Ai đang dùng máy', 'Who holds the phone'), t('Ở cửa: đăng nhập', 'The door: sign-in'), t('Ở két: chuyển tiền', 'The vault: transfer'), t('Kết quả', 'Outcome')];
  const no = `<span style="color:#7C9491">${t('Không tới được bước này', 'Never gets here')}</span>`;
  const c = [['user-check', t('1. Chủ ví', '1. The owner'), t('Đeo khẩu trang, mặt không khớp; nhập PIN đúng nhịp', 'Mask on, face fails; the PIN has the right rhythm'), t('Người nhận quen, nhập OTP', 'Known recipient, OTP'), t('Chuyển ngay', 'Money moves'), 'green'],
    ['user-switch', t('2. Người biết PIN', '2. A stranger'), t('Mặt không khớp, đúng PIN, khác nhịp; gõ câu trả lời cũng khác', 'Face fails, right PIN, wrong rhythm, in the answer too'), no, t('Gặp nhân viên', 'Meets a person'), 'amber'],
    ['robot', '3. Bot', t('Đúng PIN, nhịp đều như máy', 'Right PIN, machine-like rhythm'), no, t('Dừng ở cửa', 'Stopped at the door'), 'red'],
    ['phone-call', t('4. Chủ bị dẫn dắt', '4. Coached owner'), t('Quét mặt khớp, vào ngay', 'Face matches, straight in'), t('Đang nghe máy, 48 triệu, người mới; SmartBot hỏi', 'On a call, 48 million, new recipient; SmartBot asks'), t('Gặp nhân viên', 'Meets a person'), 'amber']];
  const cell = (x, w, y, z) => abs(x, y, w, rh, 'display:flex;align-items:center;gap:8px;font-size:14.5px;line-height:19px', z);
  let g = `<path d="M0 ${y0}H800" stroke="${teal}" stroke-width="2"/>`, s = head.map((z, i) => abs(X[i], 0, 164, 24, 'line-height:24px;font-size:15px;white-space:nowrap', `<b style="color:${teal}">${z}</b>`)).join('');
  c.forEach(([i, a, d1, d2, out, k], j) => { const y = y0 + j * rh; if (j) g += `<path d="M0 ${y}H800" stroke="${hair}" stroke-width="1.3"/>`;
    s += cell(X[0], 172, y, `${ic(i, 25)}<b style="white-space:nowrap">${a}</b>`) + cell(X[1], 216, y, `<span style="text-wrap:balance">${d1}</span>`) + cell(X[2], 214, y, `<span style="text-wrap:balance">${d2}</span>`) + abs(X[3], y + 12, 164, rh - 24, `border-radius:7px;background:${VERDICT[k][0]};color:${VERDICT[k][1]};line-height:${rh - 24}px;text-align:center;font-size:15px;white-space:nowrap`, `<b>${out}</b>`); });
  return page(H, svg(H, g) + s);
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 700 } });
  for (const [l, t] of [['vi', a => a], ['en', (a, e) => e]]) for (const [n, f] of Object.entries({ cover, story, signature, cases, login, flow, ui, market, roadmap, anatomy, method, results, arch, scenes, plan })) {
    if (ONLY.length && !ONLY.includes(n)) continue;
    const g = f(t);
    await p.setContent(`<html lang="${l}"><meta charset="utf-8"><title>${n}</title><style>${css}</style><body>${g.html}`); await p.evaluate(() => document.fonts.ready);
    const bad = await p.evaluate(() => [...document.querySelectorAll('.b,.a')].filter(e => e.tagName === 'DIV' && (e.scrollHeight > e.clientHeight + 2 && e.style.height || e.scrollWidth > e.clientWidth + 2 && e.style.width)).map(e => e.textContent.trim().slice(0, 50)));
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) console.warn(`${n}-${l} is wider than the page and would be shrunk`);
    if (bad.length) console.warn(`text overflows in ${n}-${l}:`, bad);
    await p.pdf({ path: `${OUT}/${n}-${l}.pdf`, width: `${W}px`, height: `${g.h}px`, printBackground: true, pageRanges: '1' });
  }
  await p.setContent(`<meta charset="utf-8"><title>footer</title><style>${css}html,body{width:${FOOT.w}px}</style><body>${footer()}`);
  await p.pdf({ path: `${OUT}/footer.pdf`, width: `${FOOT.w}px`, height: `${FOOT.h}px`, printBackground: true, pageRanges: '1' });
  await b.close();
})();
