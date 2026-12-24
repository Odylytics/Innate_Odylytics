// Draws the proposal figures (vi + en) as vector PDF: OUT/{cover,stats,cases,flow,method,chart,bots,arch,ui}-{vi,en}.pdf. Usage: node tools/vnpt/figures.js OUT_DIR
// Every figure is 800 px wide and printed at 170 mm, so 14 px here is about 8.5 pt on paper. Keep text at 13.5 px or more.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = path.resolve(process.argv[2] || 'fig'); fs.mkdirSync(OUT, { recursive: true });
const b64 = f => fs.readFileSync(path.join(__dirname, '../fonts', f)).toString('base64');
// Icons: Phosphor Icons 2.1.1, duotone (MIT, tools/vnpt/icons/LICENSE)
const ic = (n, size = 22, color = '#0F4F4C') => fs.readFileSync(path.join(__dirname, 'icons', `${n}.svg`), 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" style="display:block;flex:none;color:${color}" `);
const W = 800, ink = '#071A1C', teal = '#0F4F4C', mute = '#48605f', hair = '#C9D8D5';
// One meaning per colour, the same as in the tables: green = pass, amber = ask again, red = hold, blue = VNPT service
const C = { green: ['#E4F5EC', '#2E9E6B'], amber: ['#FFF3D6', '#D99A1C'], red: ['#FDE5E1', '#D9563F'], blue: ['#EAF2FD', '#5B8FD0'], plain: ['#fff', hair], soft: ['#F3F8F6', hair], dark: [teal, teal] };
const css = `@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Regular.ttf')});font-weight:400}@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Bold.ttf')});font-weight:700}
*{box-sizing:border-box;margin:0}html,body{width:${W}px}body{font-family:M;color:${ink};background:#fff;font-size:14px;line-height:1.32;text-wrap:pretty}b{font-weight:700}
.a{position:absolute}.b{position:absolute;border:1.3px solid;border-radius:8px;padding:0 11px;display:flex;flex-direction:column;justify-content:center}
.m{color:${mute};font-size:13.5px;text-wrap:balance}.t{display:flex;align-items:center;gap:8px;line-height:1.2}.n{position:absolute;width:22px;height:22px;border-radius:50%;background:${teal};color:#fff;font-weight:700;font-size:13px;line-height:22px;text-align:center}`;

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
const card = (x, y, w, h, k, icon, title, sub = '', o = '') => `<div class="b" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${C[k][0]};border-color:${C[k][1]};border-radius:11px;${o}"><div class="t">${ic(icon, 24, INK[k])}<b>${title}</b></div>${sub ? `<div class="m" style="margin-top:4px">${sub}</div>` : ''}</div>`;
const INK = { green: '#1F8A5B', amber: '#A86A00', red: '#C8452E', blue: '#2F6DB5', plain: '#0F4F4C', soft: '#0F4F4C', dark: '#fff' };
const num = (x, y, n) => `<div class="n" style="left:${x - 11}px;top:${y - 11}px">${n}</div>`;
const page = (h, body) => ({ h, html: `<div style="position:relative;width:${W}px;height:${h}px">${body}</div>` });

const img = f => `data:image/${f.endsWith('svg') ? 'svg+xml' : 'png'};base64,${fs.readFileSync(path.join(__dirname, f)).toString('base64')}`;
// Title panel. Members: [photo in tools/vnpt/team or null for initials, name, role vi, role en]; the first three roles are those of the MoMo final deck
const TEAM = [['quan-a', 'Quan M. Nguyen (1)', 'Kỹ sư AI', 'AI Engineer'], ['quan-b', 'Quan M. Nguyen (2)', 'Digital Marketing', 'Digital Marketing'], ['nghia', 'Nghia T. Tran', 'Kỹ sư Fullstack', 'Fullstack Engineer'], [null, 'Son T. Nguyen', 'Thành viên', 'Team member']];
function cover(t, l) {
  const H = 322, mint = '#7FE3C4', pale = '#B9CFCB';
  let s = `<div class="a" style="inset:0;background:${ink};border-radius:18px"></div><div class="a" style="left:28px;top:26px;height:40px;display:flex;align-items:center"><img src="${img('../assets/lockup-dark.svg')}" style="height:38px"></div>`;
  s += `<div class="a" style="right:28px;top:24px;height:42px;display:flex;align-items:center"><img src="${img('vnpt-ai-white.svg')}" style="height:42px"></div>`;
  s += `<div class="a" style="left:28px;top:94px;width:744px;color:#fff;font-size:33px;line-height:1.2;letter-spacing:-.3px"><b>${t('Giao dịch viên AI cho kênh số', 'The AI teller for digital banking')}</b></div>`;
  s += `<div class="a" style="left:28px;top:143px;width:744px;color:${pale};font-size:15.5px;line-height:1.45">${t('Tìm đúng nguyên nhân đáng ngờ, rồi mới chọn cách kiểm tra, trước khi tiền rời tài khoản.', 'Find the cause of suspicion first, then choose the check, before the money leaves.')}</div>`;
  let px = 28; [t('Hồ sơ ý tưởng Vòng 1', 'Round 1 idea proposal'), 'Track 1: The Dreamer', t('Đề 01, BFSI', 'Brief 01, BFSI')].forEach(x => { const w = Math.round(x.length * 7.6 + 26); s += `<div class="a" style="left:${px}px;top:180px;width:${w}px;height:27px;line-height:25px;border:1.2px solid #3C6663;border-radius:14px;color:${mint};text-align:center;font-size:13.5px">${x}</div>`; px += w + 8; });
  s += `<div class="a" style="left:28px;top:229px;width:744px;height:1px;background:#28504E"></div>`;
  s += `<div class="a" style="right:28px;top:177px;height:33px;display:flex;align-items:center;gap:11px;color:${pale};font-size:13.5px">Powered by <img src="${img('odylytics-dark.png')}" style="height:33px"></div>`;
  TEAM.forEach(([f, n, v, e], i) => { const x = 28 + i * 189, pic = f ? `<img src="${img(`team/${f}.png`)}" style="width:48px;height:48px;border-radius:50%;flex:none">` : `<div style="width:48px;height:48px;border-radius:50%;flex:none;background:#CFF7EC;color:${teal};text-align:center;line-height:48px;font-size:15px"><b>${n.split(' ').map(w => w[0]).filter((_, k, a) => !k || k === a.length - 1).join('')}</b></div>`;
    s += `<div class="a" style="left:${x}px;top:247px;width:182px;height:56px;display:flex;align-items:center;gap:9px;color:#fff">${pic}<div style="font-size:13.5px;line-height:1.28;white-space:nowrap"><b>${n.replace(/ \(\d\)/, '')}</b><br><span style="color:${pale};font-size:12.5px">${t(v, e)}</span></div></div>`; });
  return page(H, s);
}

// Three large figures; the sources are in the caption
function stats(t) {
  const d = [['coins', 'red', t('6.000 tỷ đồng', '6 trillion VND'), t('thiệt hại ước tính do lừa đảo trực tuyến trong 11 tháng đầu 2025', 'estimated online scam losses in the first 11 months of 2025')], ['bell-ringing', 'amber', t('8,9 triệu lượt', '8.9 million'), t('khách được hệ thống SIMO của Ngân hàng Nhà nước cảnh báo đến 20/12/2026', 'customer warnings from the State Bank’s SIMO system by 20 December 2026')], ['siren', 'green', '32%', t('nạn nhân trình báo; giả danh công an là hình thức phổ biến nhất', 'of victims report it; police impersonation is the most common scam')]];
  return page(122, d.map(([i, k, n, x], j) => `<div class="a" style="left:${j * 272}px;top:0;width:256px;height:122px;border:1.3px solid ${hair};border-radius:12px;padding:13px 14px;background:#fff"><div class="t" style="gap:9px">${ic(i, 30, INK[k])}<b style="font-size:23px;letter-spacing:-.3px;color:${INK[k]};white-space:nowrap">${n}</b></div><div class="m" style="margin-top:8px">${x}</div></div>`).join(''));
}

// Three situations against the checks a bank already has
function cases(t) {
  const L = 152, w = 208, X = i => L + i * (w + 12), rows = [[t('Đúng mã PIN', 'Right PIN'), 'lock-key'], [t('Đúng điện thoại', 'Right phone'), 'device-mobile'], [t('Khuôn mặt chặn được?', 'Would a face check stop it?'), 'scan-smiley']];
  const c = [['robot', 'red', t('Máy bị điều khiển', 'Remote-controlled phone'), t('Mã độc đọc màn hình và bấm thay khách', 'Malware reads the screen and taps for the customer'), ['ok', 'ok', 'mid'], [t('Có', 'Yes'), t('Có', 'Yes'), t('Một phần', 'Partly')], 'hand-palm', t('Giữ lại, xác minh ở kênh khác', 'Hold, verify on another channel')],
    ['user-switch', 'amber', t('Người khác biết PIN', 'Someone who knows the PIN'), t('Cầm máy của khách và nhập đúng PIN', 'Holds the customer’s phone and enters the right PIN'), ['ok', 'ok', 'ok'], [t('Có', 'Yes'), t('Có', 'Yes'), t('Có', 'Yes')], 'scan-smiley', t('Kiểm tra khuôn mặt chủ tài khoản', 'Check the account owner’s face')],
    ['phone-call', 'amber', t('Chủ bị dẫn dắt', 'Owner being coached'), t('Tự chuyển tiền theo lời kẻ lừa đảo', 'Sends the money because a scammer says so'), ['ok', 'ok', 'no'], [t('Có', 'Yes'), t('Có', 'Yes'), t('Không', 'No')], 'chats-circle', t('Hỏi, ngắt mạch thao túng, gặp nhân viên', 'Ask, pause, bring in staff')]];
  const col = { ok: C.green, mid: C.amber, no: C.red }, H = 272; let s = '';
  [[88, 36, 0], [124, 36, 1], [160, 44, 2]].forEach(([y, h, i]) => { s += `<div class="a" style="left:0;top:${y}px;width:${W}px;height:${h}px;border-top:1px solid ${hair}"></div><div class="a t" style="left:0;top:${y}px;width:${L - 8}px;height:${h}px;font-size:13.5px">${ic(rows[i][1], 22)}<span>${rows[i][0]}</span></div>`; });
  c.forEach(([i, k, a, b, st, wd, i2, need], j) => { s += card(X(j), 0, w, 80, k, i, a, b);
    [[88, 36], [124, 36], [160, 44]].forEach(([y, h], q) => { const z = col[st[q]]; s += `<div class="a" style="left:${X(j) + w / 2 - 46}px;top:${y + h / 2 - 12}px;width:92px;height:24px;line-height:22px;border-radius:12px;text-align:center;font-size:13.5px;background:${z[0]};border:1.2px solid ${z[1]}"><b>${wd[q]}</b></div>`; });
    s += `<div class="b" style="left:${X(j)}px;top:210px;width:${w}px;height:62px;background:${teal};border-color:${teal};color:#fff;border-radius:11px"><div class="t" style="gap:9px">${ic(i2, 26, '#fff')}<b style="text-wrap:balance">${need}</b></div></div>`; });
  s += `<div class="a t" style="left:0;top:210px;width:${L - 8}px;height:62px">${ic('signpost', 24)}<b>${t('Cách xử lý đúng', 'The right response')}</b></div>`;
  return page(H, s);
}

// From touches to a decision, drawn with real StrokePIN data (PIN 112233: two entries of user11, one of user1; risk scores of E29, new recipient, E36)
const TAPS = [[[0, 54], [157, 211], [412, 499], [568, 648], [792, 864], [932, 1002]], [[0, 64], [166, 229], [414, 484], [579, 657], [833, 905], [992, 1061]], [[0, 111], [220, 310], [401, 525], [584, 681], [816, 929], [999, 1086]]];
const HIST = { own: [0, .95, 5.24, 9.28, 10.22, 10.14, 9.88, 9.11, 12.97, 9.11, 7.39, 4.98, 3.35, 1.98, 1.55, 1.37, .95, .52, .34, .34, 0, .09, .17, .09, 0, 0], imp: [0, 0, .04, .17, .26, .56, .82, 2.36, 4.51, 8.2, 8.72, 7, 6.1, 9.06, 11.6, 13.02, 10.61, 7.04, 4.21, 1.8, 1.59, 1.2, .52, .26, .3, 0] }; // % per bin of 0.025 from 0.15
function method(t) {
  const H = 324, P = [0, 262, 508], pw = [246, 230, 292]; let s = '', g = '';
  const head = (i, n, x) => `<div class="a" style="left:${P[i]}px;top:0;width:${pw[i]}px;height:${H}px;border:1.3px solid ${hair};border-radius:13px;background:${i === 1 ? C.soft[0] : '#fff'}"></div>${num(P[i] + 23, 23, n)}<div class="a" style="left:${P[i] + 42}px;top:12px;width:${pw[i] - 50}px;height:22px;line-height:22px"><b>${x}</b></div>`;
  s += head(0, 1, t('Nhịp nhập PIN', 'PIN rhythm')) + head(1, 2, t('Hai mô hình đã học', 'Two trained models')) + head(2, 3, t('Ngưỡng theo ngân sách', 'Threshold from the budget'));
  // 1: rhythm strips
  const sx = 16, sc = 214 / 1100;
  [[t('Chủ tài khoản, lần 1', 'Owner, entry 1'), '#1F8A5B'], [t('Chủ tài khoản, lần 2', 'Owner, entry 2'), '#1F8A5B'], [t('Người khác, cùng mã PIN', 'Someone else, same PIN'), '#C8452E']].forEach(([n, c], i) => { const y = 48 + i * 64; s += `<div class="a m" style="left:${sx}px;top:${y}px;white-space:nowrap">${n}</div>`; g += `<path d="M${sx} ${y + 45.5}H${sx + 214}" stroke="${hair}"/>`; TAPS[i].forEach(([a, b]) => { g += `<rect x="${sx + a * sc}" y="${y + 23}" width="${(b - a) * sc}" height="22" rx="3" fill="${c}"/>`; }); });
  s += `<div class="a m" style="left:${sx}px;top:246px;width:216px">${t('Mỗi khối là một lần chạm: bề rộng là thời gian giữ phím, khoảng trống là thời gian chuyển phím.', 'Each block is one touch: its width is the hold time, the gap is the time between keys.')}</div>`;
  // 2: models
  [['robot', t('Người hay máy?', 'Human or machine?'), t('Độ đều của nhịp, vị trí chạm', 'Regularity, touch position')], ['user-check', t('Chủ hay người khác?', 'Owner or other?'), t('Khoảng cách tới mẫu nhịp', 'Distance to the template')], ['receipt', t('Ngữ cảnh', 'Context'), t('Người nhận mới, phát lại', 'New recipient, replay')]].forEach((c, i) => { s += card(P[1] + 13, 46 + i * 74, 204, 66, 'plain', ...c); });
  s += `<div class="a t" style="left:${P[1] + 13}px;top:274px;width:204px;height:42px;justify-content:center;background:${teal};color:#fff;border-radius:11px"><b>${t('Một điểm rủi ro 0–1', 'One risk score, 0–1')}</b></div>`; g += line(`M${P[1] + 115} 260V273`);
  // 3: histogram
  const hx = P[2] + 18, bw = 256 / 26, by = 262, k = 11.5, th = hx + (0.428 - 0.15) / 0.025 * bw;
  g += `<rect x="${th}" y="74" width="${hx + 256 - th}" height="${by - 74}" fill="#FFF3D6"/>`;
  const area = (v, c) => { let q = `M${hx} ${by}`; v.forEach((p, i) => { q += `V${(by - p * k).toFixed(1)}H${(hx + (i + 1) * bw).toFixed(1)}`; }); return `<path d="${q}V${by}Z" fill="${c}" fill-opacity=".5" stroke="${c}" stroke-width="1.4"/>`; };
  g += area(HIST.own, '#1F8A5B') + area(HIST.imp, '#C8452E') + `<path d="M${hx} ${by}H${hx + 256}" stroke="#8FA5A3"/><path d="M${th} 70V${by}" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  s += `<div class="a" style="left:${hx}px;top:44px;font-size:13.5px;color:#1F7A50"><b>${t('Chủ thật', 'Owners')}</b></div><div class="a" style="left:${th + 4}px;top:44px;width:${hx + 256 - th - 4}px;text-align:right;font-size:13.5px;color:#C8452E"><b>${t('Người lạ biết PIN', 'Strangers with PIN')}</b></div>`;
  s += `<div class="a m" style="left:${th - 60}px;top:${by + 3}px;width:120px;text-align:center">${t('ngưỡng', 'threshold')}</div><div class="a m" style="left:${hx}px;top:${by + 3}px">${t('thấp', 'low')}</div><div class="a m" style="left:${hx + 156}px;top:${by + 3}px;width:100px;text-align:right">${t('rủi ro cao', 'high risk')}</div>`;
  s += `<div class="a m" style="left:${hx}px;top:286px;width:262px">${t('Bên phải ngưỡng bị hỏi thêm: 15% phiên của chủ, 73% phiên của người lạ.', 'Right of the threshold is asked: 15% of owner sessions, 73% of strangers’.')}</div>`;
  g += line(`M${P[0] + pw[0]} 165H${P[1] - 1}`) + line(`M${P[1] + pw[1]} 165H${P[2] - 1}`);
  return page(H, s + svg(H, g));
}

function bots(t) {
  const H = 214, sc = [1.6, 1.9]; let g = '', s = '';
  const G = '#1F8A63', A = '#D99A1C', R = '#D9563F', N = '#9DB2AF';
  const bar = (x, y, v, k, c, h = 18) => { const w = v * k; g += `<path d="M${x} ${y}h${w - 4}q4 0 4 4v${h - 8}q0 4 -4 4h${4 - w}z" fill="${c}"/>`; s += `<div class="a" style="left:${x + w + 7}px;top:${y - 1}px;line-height:${h + 2}px"><b>${v}%</b></div>`; };
  s += `<div class="a" style="left:0;top:0"><b>${t('Hiện nay: bot bị chặn lại', 'Today: bots stopped')}</b></div><div class="a" style="left:428px;top:0"><b>${t('Thử nghiệm mới: phiên bị nhận là máy', 'New experiment: flagged as a machine')}</b></div>`;
  [[t('Bot đơn giản', 'Simple bot'), 100, G], [t('Phát lại, lệch 10%', 'Replay, 10% noise'), 100, G], [t('Phát lại, lệch 15%', 'Replay, 15% noise'), 43, A], [t('Bot biết mẫu', 'Template-aware bot'), 18, R]].forEach(([n, v, c], i) => { const y = 36 + i * 42; s += `<div class="a" style="left:0;width:138px;top:${y - 6}px;height:30px;line-height:30px;text-align:right">${n}</div>`; bar(150, y, v, sc[0], c); });
  g += `<path d="M150 28V190" stroke="#8FA5A3"/><path d="M548 28V190" stroke="#8FA5A3"/><path d="M400 4V200" stroke="${hair}"/>`;
  [[t('Bot biết mẫu', 'Template-aware bot'), 17, 72, G], [t('Chủ thật (báo nhầm)', 'Real owner (false alarm)'), 5, 7, A]].forEach(([n, a, b, c], i) => { const y = 38 + i * 78; s += `<div class="a t" style="left:416px;width:122px;top:${y - 2}px;height:46px;justify-content:flex-end;text-align:right;text-wrap:balance">${n}</div>`; bar(548, y, a, sc[1], N); bar(548, y + 23, b, sc[1], c); });
  s += `<div class="a m" style="left:548px;top:192px;white-space:nowrap"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${N}"></span> ${t('mô hình hiện nay', 'current model')} &nbsp; <span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:linear-gradient(90deg,${G} 50%,${A} 50%)"></span> ${t('bản thử nghiệm', 'experiment')}</div>`;
  return page(H, svg(H, g) + s);
}

function flow(t) {
  const X = i => 32 + i * 195, w = 183, mid = i => X(i) + w / 2, R = X(3) + w, H = 480, mx = (mid(1) + mid(2)) / 2;
  const cols = [
    ['green', 'user-check', t('Bình thường', 'Normal'), t('Đúng nhịp của chủ, giao dịch quen thuộc', 'Matches the owner’s rhythm, usual transfer'), 'plain', 'check-circle', t('Không hỏi gì', 'No question'), t('Khách không thấy thêm bước nào', 'The customer sees no extra step')],
    ['amber', 'user-switch', t('Nghi người khác', 'Someone else?'), t('Khác thói quen của chủ, hoặc hơi giống máy', 'Unlike the owner’s habit, or slightly machine-like'), 'blue', 'scan-smiley', 'VNPT eKYC', t('Khuôn mặt sống khớp ảnh đăng ký, có ghi rõ số tiền và người nhận', 'Live face against the enrolment photo, with the amount and recipient')],
    ['amber', 'phone-call', t('Nghi bị dẫn dắt', 'Being coached?'), t('Đúng chủ, đang nghe máy, người nhận mới', 'The owner, but on a call, to a new recipient'), 'blue', 'chats-circle', 'VNPT SmartBot', t('Hỏi 2–3 câu như giao dịch viên, có một câu ngoài dự tính', 'Asks 2–3 questions like a teller, one of them unexpected')],
    ['red', 'robot', t('Nghi là máy', 'A machine?'), t('Nhịp quá đều, phát lại, máy bị điều khiển', 'Too regular, replayed, or remote-controlled'), 'red', 'hand-palm', t('Tạm giữ', 'Hold'), t('Xác minh qua kênh khác, không dùng máy đang bị nghi', 'Verify on another channel, not on the suspect phone')]];
  const lab = (y, h, s) => `<div class="a" style="left:0;top:${y}px;width:22px;height:${h}px;display:flex;align-items:center;justify-content:center;background:#EAF1EF;border-radius:7px"><b style="writing-mode:vertical-rl;transform:rotate(180deg);color:${teal};font-size:13.5px;white-space:nowrap">${s}</b></div>`;
  const pill = (cx, cy, pw, s2, k) => `<div class="a" style="left:${cx - pw / 2}px;top:${cy - 12}px;width:${pw}px;height:24px;line-height:22px;border-radius:12px;background:${C[k][0]};border:1.3px solid ${C[k][1]};text-align:center;font-size:13.5px"><b>${s2}</b></div>`;
  const y1 = 82, h1 = 88, y2 = 193, h2 = 104, yq = 319, y3 = 392, h3 = 86, wo = (R - X(0) - 12) / 2;
  let s = '', d = plain(`M${(X(0) + R) / 2} 50V66`) + line(route([[(X(0) + R) / 2, 66], [mid(0), 66], [mid(0), y1 - 1]])) + line(route([[(X(0) + R) / 2, 66], [mid(3), 66], [mid(3), y1 - 1]])) + line(`M${mid(1)} 66V${y1 - 1}`) + line(`M${mid(2)} 66V${y1 - 1}`);
  cols.forEach((c, i) => { s += card(X(i), y1, w, h1, ...c.slice(0, 4)) + card(X(i), y2, w, h2, ...c.slice(4)); d += line(`M${mid(i)} ${y1 + h1}V${y2 - 1}`); });
  // Both checks meet in one question, so no line crosses another
  const q = [mx - 122, mx + 122];
  d += line(`M${mid(1)} ${y2 + h2}V${yq - 1}`) + line(`M${mid(2)} ${y2 + h2}V${yq - 1}`) + line(`M${mid(0)} ${y2 + h2}V${y3 - 1}`) + line(`M${mid(3)} ${y2 + h2}V${y3 - 1}`);
  d += line(route([[q[0], yq + 19], [mid(0) + 100, yq + 19], [mid(0) + 100, y3 - 1]])) + line(route([[q[1], yq + 19], [mid(3) - 100, yq + 19], [mid(3) - 100, y3 - 1]]));
  s += `<div class="a" style="left:${q[0]}px;top:${yq}px;width:244px;height:38px;border-radius:19px;background:#fff;border:1.6px solid ${teal};display:flex;align-items:center;justify-content:center;gap:7px"><b>${t('Kết quả kiểm tra có ổn không?', 'Does the check come out fine?')}</b></div>`;
  s += card(X(0), y3, wo, h3, 'green', 'paper-plane-tilt', t('Tiền được chuyển', 'The transfer goes through'), t('Hệ thống của ngân hàng thực hiện lệnh. Khách thật chỉ bị hỏi trong mức ngân sách đã đặt', 'The bank’s systems execute it. Genuine customers are interrupted only within the budget'));
  s += card(X(0) + wo + 12, y3, wo, h3, 'red', 'headset', t('Tạm giữ, nhân viên quyết định', 'On hold, a fraud officer decides'), t('Nhận hồ sơ có nguyên nhân, bằng chứng, quy trình. Kết luận thành nhãn để hiệu chỉnh mô hình', 'Receives the cause, evidence and procedure. The verdict becomes a label for recalibration'));
  const bar = `<div class="a" style="left:${X(0)}px;top:4px;width:${R - X(0)}px;height:46px;background:${teal};border-radius:11px;color:#fff;display:flex;align-items:center;justify-content:center;gap:10px">${ic('device-mobile', 26, '#fff')}<b>${t('Khách bấm chuyển tiền: Innate chấm hành vi và ngữ cảnh trước khi tiền rời tài khoản', 'The customer confirms: Innate scores behaviour and context before the money leaves')}</b></div>`;
  return page(H, svg(H, d) + bar + s + pill(mid(0) + 100, yq + 46, 62, t('Ổn', 'Yes'), 'green') + pill(mid(3) - 100, yq + 46, 86, t('Đáng ngờ', 'No'), 'red')
    + lab(y1, h1, t('Dấu hiệu', 'Signs')) + lab(y2, h2, t('Kiểm tra', 'Check')) + lab(y3, h3, t('Kết quả', 'Outcome')));
}

// Three columns; the top and the bottom row share the same edges
function arch(t) {
  const L = [0, 196], M = [232, 336], N = [604, 196], T = 404, Y = 472, B = 118, H = Y + B; let d = '', s = '';
  const zone = ([x, w], y, h, k, icon, title) => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:1.5px solid ${C[k][1]};background:${C[k][0]};border-radius:14px"></div><div class="a t" style="left:${x + 14}px;top:${y + 11}px;width:${w - 28}px;height:26px;color:${teal};font-size:14.5px">${ic(icon, 26, INK[k])}<b>${title}</b></div>`;
  const foot = ([x, w], tx) => `<div class="a m" style="left:${x + 14}px;top:${Y + 44}px;width:${w - 28}px;text-wrap:balance">${tx}</div>`;
  s += zone(L, 0, T, 'soft', 'device-mobile', t('App ngân hàng, ví', 'Bank or wallet app'));
  s += card(12, 50, 172, 165, 'plain', 'fingerprint', 'Innate SDK', t('Thời điểm và tọa độ chạm, kiểu nhập, ngữ cảnh giao dịch. Không gửi nội dung ghi chú', 'Touch timing and position, input kind, transfer context. Note text is never sent'));
  s += card(12, 227, 172, 165, 'plain', 'identification-card', t('Màn xác minh', 'Verification'), t('Kiểm tra khuôn mặt, câu hỏi của trợ lý AI, thông báo tạm giữ', 'Face check, questions from the AI assistant, hold notice'));
  s += zone(M, 0, T, 'green', 'shield-check', t('Lõi Innate, đội tự xây', 'Innate core, built by the team'));
  [['robot', t('Người / máy', 'Human / bot'), 'LightGBM'], ['user-check', t('Chủ / người lạ', 'Owner / other'), 'LightGBM'], ['repeat', t('Phát lại', 'Replay'), t('So khớp nhịp', 'Rhythm matching')], ['receipt', t('Ngữ cảnh', 'Context'), t('Người nhận, số tiền', 'Recipient, amount')]].forEach((c, i) => { s += card(M[0] + 12 + (i % 2) * 160, 50 + (i >> 1) * 72, 152, 64, 'plain', c[0], c[1], c[2], 'padding:0 9px'); });
  s += card(M[0] + 12, 210, 312, 82, 'plain', 'gauge', t('Ngân sách làm phiền', 'Friction budget'), t('Ngưỡng riêng cho từng nhóm giao dịch (split conformal)', 'One threshold per transaction group (split conformal)'));
  s += card(M[0] + 12, 310, 312, 82, 'plain', 'signpost', t('Bộ định tuyến nguyên nhân', 'Cause router'), t('Luật tường minh chọn một trong bốn nhánh xử lý ở Hình 3', 'Explicit rules pick one of the four paths in Figure 3'));
  d += line('M400 186V209') + line('M400 292V309');
  s += zone(N, 0, T, 'blue', 'brain', t('VNPT AI, qua API', 'VNPT AI, over APIs'));
  [['scan-smiley', 'eKYC', t('Khuôn mặt sống, so khớp ảnh đăng ký', 'Live face, match with enrolment photo')], ['chats-circle', 'SmartBot', t('Hỏi khách, tra quy trình cho nhân viên', 'Asks customers, finds procedures for staff')], ['speaker-high', 'SmartVoice', t('Đọc câu hỏi khi khách bấm nút loa', 'Reads questions when the speaker is tapped')], ['megaphone', 'vnSocial', t('Mở rộng: theo dõi kịch bản lừa đảo mới', 'Extension: follows new scam scripts')]].forEach((c, i) => { s += card(616, 50 + i * 87, 172, 81, 'plain', c[0], c[1], c[2], i === 3 ? 'border-style:dashed' : ''); });
  s += zone(L, Y, B, 'plain', 'bank', t('Ngân hàng', 'The bank')) + foot(L, t('Giữ quyền quyết định cuối, thực hiện lệnh, gửi thêm điểm từ SIMO nếu có', 'Keep the final decision, execute transfers, add SIMO scores if any'));
  s += zone(M, Y, B, 'plain', 'headset', t('Nhân viên chống gian lận', 'Fraud officers')) + foot(M, t('Nhận hàng đợi hồ sơ gồm nguyên nhân, dòng thời gian, kết quả kiểm tra; liên hệ khách, kết luận và gán nhãn', 'Work through a case queue with the cause, timeline and check results; contact the customer, conclude and label'));
  s += zone(N, Y, B, 'plain', 'notebook', t('Nhật ký và nhãn', 'Audit log, labels')) + foot(N, t('Ghi mọi bước để kiểm toán; nhãn giúp hiệu chỉnh ngưỡng và mô hình', 'Log every step for audit; labels recalibrate thresholds and models'));
  const g = (T + Y) / 2;
  d += line('M196 132H231') + line('M569 202H603', 'marker-start="url(#h)"');
  d += line(route([[290, T], [290, g], [150, g], [150, Y - 1]])) + line(`M50 ${Y}V${T + 1}`) + line(`M400 ${T}V${Y - 1}`) + line(`M568 ${Y + B / 2}H603`);
  d += line(route([[700, Y], [700, g], [510, g], [510, T + 1]]), 'stroke-dasharray="5 4"');
  return page(H, s + svg(H, d) + num(214, 110, 1) + num(544, 24, 2) + num(586, 180, 3) + num(214, g, 4) + num(400, g, 5) + num(605, g, 6));
}

function chart(t) {
  const rows = [[t('Luật cũ, một ngưỡng chung', 'Old rule, one threshold'), 45, 96], [t('Ngân sách 20%', 'Budget 20%'), 20, 80], [t('Ngân sách 15%', 'Budget 15%'), 15, 73], [t('Ngân sách 10%', 'Budget 10%'), 10, 66], [t('Ngân sách 5%', 'Budget 5%'), 5, 48]];
  const x = [208, 520], sc = 2.25, y0 = 42, rh = 34, H = 236, end = y0 + rows.length * rh;
  let g = '', s = `<div class="a" style="left:0;top:${y0 + 2 * rh + 1}px;width:800px;height:${rh - 2}px;background:#E4F5EC;border-radius:8px"></div>`;
  [[t('Chủ thật bị hỏi', 'Real owners interrupted'), t('càng thấp càng tốt', 'lower is better'), '#7C9491'], [t('Người lạ bị chặn lại', 'Strangers stopped'), t('càng cao càng tốt', 'higher is better'), '#1F8A63']].forEach((p, k) => {
    s += `<div class="a" style="left:${x[k]}px;top:6px"><b>${p[0]}</b> <span class="m">(${p[1]})</span></div>`;
    [0, 25, 50, 75, 100].forEach(v => { const gx = x[k] + v * sc; g += `<path d="M${gx} ${y0 - 6}V${end}" stroke="${v ? '#E3ECEA' : '#8FA5A3'}" stroke-width="1"/>`; s += `<div class="a m" style="left:${gx - 24}px;top:${end + 4}px;width:48px;text-align:center">${v}%</div>`; });
    rows.forEach((r, i) => { const w = r[k + 1] * sc, y = y0 + i * rh + 8; g += `<path d="M${x[k]} ${y}h${w - 4}q4 0 4 4v10q0 4 -4 4h${4 - w}z" fill="${p[2]}"/>`; s += `<div class="a" style="left:${x[k] + w + 7}px;top:${y - 1}px;line-height:20px"><b>${r[k + 1]}%</b></div>`; });
  });
  rows.forEach((r, i) => { s += `<div class="a" style="left:0;width:196px;top:${y0 + i * rh}px;height:${rh}px;line-height:${rh}px;text-align:right">${i === 2 ? `<b>${r[0]}</b>` : r[0]}</div>`; });
  const [bg, ...rest] = s.split('</div>'); // band first, then grid and bars, then text
  return page(H, bg + '</div>' + svg(H, g) + rest.join('</div>'));
}

function ui(t) {
  const bub = (x, me) => `<div style="max-width:90%;width:fit-content;${me ? 'margin-left:auto;background:#0F4F4C;color:#fff' : 'background:#EDF4F2'};border-radius:11px;padding:7px 10px;font-size:13.5px;margin-top:8px">${x}</div>`;
  const head = (i, h) => `<div class="t" style="font-size:15.5px">${ic(i, 24)}<b>${h}</b></div>`;
  const phone = (x, i, h, body, foot = '') => `<div class="a" style="left:${x}px;top:0;width:236px;height:496px;border:6px solid ${ink};border-radius:28px;padding:16px 13px 14px;display:flex;flex-direction:column">${head(i, h)}${body}<div style="margin-top:auto">${foot}</div></div>`;
  const btn = (x, p) => `<div style="text-align:center;border-radius:9px;padding:8px 4px;font-weight:700;font-size:13.5px;margin-top:8px;${p ? `background:${teal};color:#fff;border:1.5px solid ${teal}` : `border:1.5px solid ${teal};color:${teal}`}">${x}</div>`;
  const tx = `<div style="margin-top:10px;padding:9px 11px;font-size:13.5px;border:1.3px solid ${hair};border-radius:9px">${t('Bạn đang chuyển', 'You are sending')}<br><b style="font-size:19px">${t('48.000.000 đ', '48,000,000 VND')}</b><br>${t('cho <b>NGUYEN VAN A</b>, người nhận mới', 'to <b>NGUYEN VAN A</b>, a new recipient')}</div>`;
  const face = `<svg width="150" height="176" viewBox="0 0 150 176" style="display:block;margin:16px auto 10px"><defs><clipPath id="o"><ellipse cx="75" cy="88" rx="62" ry="80"/></clipPath></defs><g clip-path="url(#o)"><rect width="150" height="176" fill="#EDF4F2"/><path d="M14 176c4-34 28-44 61-44s57 10 61 44z" fill="#A9C2BD"/><rect x="62" y="108" width="26" height="34" rx="12" fill="#C2D5D1"/><ellipse cx="75" cy="82" rx="31" ry="38" fill="#D3E2DE"/><path d="M42 84c-4-36 14-50 33-50s37 14 33 50c-4-18-10-26-16-29-12 6-32 6-38 2-6 4-10 12-12 27z" fill="#7C9491"/></g><ellipse cx="75" cy="88" rx="62" ry="80" fill="none" stroke="#2E9E6B" stroke-width="4" stroke-dasharray="300 150" stroke-linecap="round"/></svg>`;
  const li = (a, b) => `<div style="display:grid;grid-template-columns:92px 1fr;gap:10px;border-top:1px solid ${hair};padding:7px 0;font-size:13.5px"><span class="m">${a}</span><b>${b}</b></div>`;
  return page(496, phone(0, 'scan-smiley', t('Xác minh khuôn mặt', 'Face check'), `${tx}${face}<div class="m" style="text-align:center">${t('Nhìn thẳng. Chỉ tiếp tục nếu chính bạn muốn chuyển khoản này.', 'Look straight ahead. Continue only if you want to make this transfer.')}</div>`, btn(t('Không phải tôi chuyển', 'I did not start this')))
    + phone(248, 'chats-circle', t('Trợ lý AI ngân hàng', 'Bank AI assistant'), `${bub(t('Tôi là trợ lý AI. Xin hỏi nhanh 2 câu trước khi chuyển 48 triệu cho người nhận mới. Bạn chuyển để làm gì?', 'I am an AI assistant. Two quick questions about this 48 million transfer. What is it for?'))}${bub(t('Cho con làm nhà', 'My son’s new house'), 1)}${bub(t('Số tài khoản này con bạn gửi, hay có người đọc qua điện thoại?', 'Did your son send this account number, or did someone read it on the phone?'))}${bub(t('Anh công an đọc cho tôi', 'The police read it to me'), 1)}${bub(t('Công an không yêu cầu chuyển tiền để điều tra. Hãy gác máy. Giao dịch đang được giữ lại.', 'Police never ask for a transfer. Please hang up. Your money is on hold.'))}`, btn(t('Gặp nhân viên', 'Talk to a person')))
    + `<div class="a" style="left:496px;top:0;width:304px;height:496px;border:1.3px solid ${hair};border-radius:14px;padding:16px;display:flex;flex-direction:column">${head('headset', t('Hồ sơ cho nhân viên', 'Case file for staff'))}<div style="display:flex;gap:6px;margin:8px 0 10px;font-size:13.5px"><b style="background:${C.red[0]};border-radius:6px;padding:2px 8px">${t('Ưu tiên cao', 'High priority')}</b><b style="background:${C.amber[0]};border-radius:6px;padding:2px 8px">${t('Đang tạm giữ', 'On hold')}</b></div>
  ${li(t('Nguyên nhân', 'Cause'), t('Nghi bị dẫn dắt', 'Possibly coached'))}${li(t('Hành vi', 'Behaviour'), t('Đúng nhịp của chủ', 'Matches the owner'))}${li(t('Người nhận', 'Recipient'), t('Mới, lần đầu', 'New, first time'))}${li(t('Kịch bản', 'Script'), t('Giả danh công an', 'Police impersonation'))}${li(t('Câu trả lời', 'Answers'), t('Nói là cho con, nhưng người lạ đọc số tài khoản', 'For a son, but a stranger gave the number'))}
  <div style="background:${C.blue[0]};border-radius:9px;padding:10px 12px;font-size:13.5px;margin-top:6px"><b>SmartBot, ${t('quy trình mẫu mục 4.2', 'sample procedure 4.2')}</b><br>${t('Gọi khách qua số đã đăng ký. Không nhắc nội dung nghi ngờ khi khách còn giữ máy với người khác.', 'Call the registered number. Do not mention the suspicion while the customer is on another call.')}</div>
  <div style="margin-top:auto">${btn(t('Gọi khách', 'Call the customer'), 1)}<div style="display:flex;gap:8px"><div style="flex:1">${btn(t('Cho chuyển', 'Release'))}</div><div style="flex:1">${btn(t('Giữ tiếp', 'Keep hold'))}</div></div></div></div>`);
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 700 } });
  for (const [l, t] of [['vi', a => a], ['en', (a, e) => e]]) for (const [n, f] of Object.entries({ cover, stats, cases, flow, method, chart, bots, arch, ui })) {
    const g = f(t);
    await p.setContent(`<html lang="${l}"><meta charset="utf-8"><title>${n}</title><style>${css}</style><body>${g.html}`); await p.evaluate(() => document.fonts.ready);
    const bad = await p.evaluate(() => [...document.querySelectorAll('.b,.a')].filter(e => e.tagName === 'DIV' && (e.scrollHeight > e.clientHeight + 2 && e.style.height || e.scrollWidth > e.clientWidth + 2 && e.style.width)).map(e => e.textContent.trim().slice(0, 50)));
    if (bad.length) console.warn(`text overflows in ${n}-${l}:`, bad);
    await p.pdf({ path: `${OUT}/${n}-${l}.pdf`, width: `${W}px`, height: `${g.h}px`, printBackground: true, pageRanges: '1' });
  }
  await b.close();
})();
