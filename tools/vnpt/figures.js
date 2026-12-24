// Draws the proposal figures (vi + en) as vector PDF: OUT/{flow,arch,chart,ui}-{vi,en}.pdf. Usage: node tools/vnpt/figures.js OUT_DIR
// Every figure is 800 px wide and printed at 170 mm, so 14 px here is about 8.5 pt on paper. Keep text at 13.5 px or more.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = path.resolve(process.argv[2] || 'fig'); fs.mkdirSync(OUT, { recursive: true });
const b64 = f => fs.readFileSync(path.join(__dirname, '../fonts', f)).toString('base64');
const W = 800, ink = '#071A1C', teal = '#0F4F4C', mute = '#48605f', hair = '#C9D8D5';
// One meaning per colour, the same as in the tables: green = pass, amber = ask again, red = hold, blue = VNPT service
const C = { green: ['#E4F5EC', '#2E9E6B'], amber: ['#FFF3D6', '#D99A1C'], red: ['#FDE5E1', '#D9563F'], blue: ['#EAF2FD', '#5B8FD0'], plain: ['#fff', hair], soft: ['#F3F8F6', hair], dark: [teal, teal] };
const css = `@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Regular.ttf')});font-weight:400}@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Bold.ttf')});font-weight:700}
*{box-sizing:border-box;margin:0}html,body{width:${W}px}body{font-family:M;color:${ink};background:#fff;font-size:14px;line-height:1.32}b{font-weight:700}
.a{position:absolute}.b{position:absolute;border:1.3px solid;border-radius:8px;padding:0 11px;display:flex;flex-direction:column;justify-content:center}
.m{color:${mute};font-size:13.5px}.n{position:absolute;width:22px;height:22px;border-radius:50%;background:${teal};color:#fff;font-weight:700;font-size:13px;line-height:22px;text-align:center}`;

// Absolute boxes + an SVG layer for the arrows, so every line starts and ends exactly on an edge
const box = (x, y, w, h, k, title, sub = '', o = '') => `<div class="b" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${C[k][0]};border-color:${C[k][1]};${o}">${title ? `<b>${title}</b>` : ''}${sub ? `<div class="m">${sub}</div>` : ''}</div>`;
const line = (d, o = '') => `<path d="${d}" fill="none" stroke="${teal}" stroke-width="1.6" stroke-linejoin="round" marker-end="url(#h)" ${o}/>`;
const plain = d => `<path d="${d}" fill="none" stroke="${teal}" stroke-width="1.6" stroke-linejoin="round"/>`;
const svg = (h, body) => `<svg class="a" style="left:0;top:0" width="${W}" height="${h}"><defs><marker id="h" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0.5 0.5L7.5 4L0.5 7.5z" fill="${teal}"/></marker></defs>${body}</svg>`;
const num = (x, y, n) => `<div class="n" style="left:${x - 11}px;top:${y - 11}px">${n}</div>`;
const page = (h, body) => ({ h, html: `<div style="position:relative;width:${W}px;height:${h}px">${body}</div>` });

function flow(t) {
  const X = i => 32 + i * 194, w = 186, mid = i => X(i) + w / 2, H = 484;
  const cols = [
    ['green', t('Bình thường', 'Normal'), t('Đúng nhịp của chủ, giao dịch quen thuộc', 'Matches the owner’s rhythm, usual transfer'), 'plain', t('Không hỏi gì', 'No question'), t('Khách không thấy thêm bước nào', 'The customer sees no extra step')],
    ['amber', t('Nghi người khác', 'Someone else?'), t('Là người thật nhưng khác thói quen của chủ', 'Human, but unlike the owner’s habit'), 'blue', 'VNPT eKYC', t('Khuôn mặt sống khớp ảnh đăng ký; màn hình ghi rõ số tiền, người nhận', 'Live face against the enrolment photo; amount and recipient on screen')],
    ['amber', t('Nghi bị dẫn dắt', 'Being coached?'), t('Đúng chủ nhưng giống kịch bản lừa đảo', 'The owner, but the context fits a scam script'), 'blue', 'VNPT SmartBot', t('Hỏi 2–3 câu như giao dịch viên, có một câu ngoài dự tính', 'Asks 2–3 questions like a teller, one of them unexpected')],
    ['red', t('Nghi máy điều khiển', 'A machine?'), t('Nhịp quá đều, phát lại, chữ điền không qua phím', 'Too regular, replayed, text set without keys'), 'red', t('Tạm giữ', 'Hold'), t('Xác minh qua kênh khác, không dùng chiếc máy đang bị nghi', 'Verify on another channel, not on the suspect phone')]];
  const lab = (y, h, s) => `<div class="a" style="left:0;top:${y}px;width:24px;height:${h}px;display:flex;align-items:center;justify-content:center"><b style="writing-mode:vertical-rl;transform:rotate(180deg);color:${teal};font-size:13.5px;white-space:nowrap">${s}</b></div>`;
  let s = '', d = plain(`M${mid(0)} 62H${mid(3)}`) + plain(`M${(mid(0) + mid(3)) / 2} 48V62`);
  cols.forEach((c, i) => {
    s += box(X(i), 78, w, 92, c[0], c[1], c[2]) + box(X(i), 194, w, 112, c[3], c[4], c[5]);
    d += line(`M${mid(i)} 62V77`) + line(`M${mid(i)} 170V193`);
  });
  // Both checks meet in one question, so no line crosses another
  const y = 392, q = [306, 526], word = (x, s2) => `<div class="a" style="left:${x}px;top:317px;width:104px;text-align:center"><b style="font-size:13.5px">${s2}</b></div>`;
  s += box(X(0), y, 377, 92, 'green', t('Tiền được chuyển', 'The transfer goes through'), t('Hệ thống của ngân hàng thực hiện lệnh. Khách thật chỉ bị hỏi trong mức ngân sách đã đặt', 'The bank’s systems execute it. Genuine customers are interrupted only within the budget'));
  s += box(X(0) + 391, y, 377, 92, 'red', t('Tạm giữ, nhân viên quyết định', 'On hold, a fraud officer decides'), t('Nhận hồ sơ có nguyên nhân, bằng chứng, quy trình. Kết luận thành nhãn để hiệu chỉnh mô hình', 'Receives the cause, evidence and procedure. The verdict becomes a label for recalibration'));
  s += box(q[0], 326, q[1] - q[0], 34, 'amber', '', '') + `<div class="a" style="left:${q[0]}px;top:326px;width:${q[1] - q[0]}px;line-height:34px;text-align:center"><b>${t('Kết quả có ổn không?', 'Does it check out?')}</b></div>`;
  s += word(198, t('Ổn', 'Yes')) + word(530, t('Đáng ngờ', 'No'));
  d += line(`M${mid(0)} 306V391`) + line(`M${mid(3)} 306V391`) + line(`M${mid(1)} 306V325`) + line(`M${mid(2)} 306V325`);
  d += line(`M${q[0]} 343H210V391`) + line(`M${q[1]} 343H622V391`);
  return page(H, svg(H, d) + box(X(0), 6, 768, 42, 'dark', '', '', 'color:#fff') + `<div class="a" style="left:${X(0)}px;top:6px;width:768px;height:42px;line-height:42px;text-align:center;color:#fff"><b>${t('Khách bấm chuyển tiền: Innate chấm hành vi và ngữ cảnh trước khi tiền rời tài khoản', 'The customer confirms: Innate scores behaviour and context before the money leaves')}</b></div>`
    + s + lab(78, 92, t('Dấu hiệu', 'Signs')) + lab(194, 112, t('Kiểm tra', 'Check')) + lab(y, 92, t('Kết quả', 'Outcome')));
}

function arch(t) {
  const H = 550; let d = '', s = '';
  const zone = (x, y, w, h, k, title) => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:1.5px solid ${C[k][1]};background:${C[k][0]};border-radius:12px"></div><div class="a" style="left:${x + 12}px;top:${y + 9}px;width:${w - 24}px;color:${teal};font-size:14.5px"><b>${title}</b></div>`;
  // Top row: phone | Innate core | VNPT AI
  s += zone(0, 0, 176, 372, 'soft', t('App ngân hàng / ví', 'Bank / wallet app'));
  s += box(12, 40, 152, 148, 'plain', 'Innate SDK', t('Thời điểm và tọa độ chạm, kiểu nhập, ngữ cảnh giao dịch. Không gửi nội dung ghi chú', 'Touch timing and position, input kind, transfer context. Note text is never sent'));
  s += box(12, 212, 152, 148, 'plain', t('Màn hình xác minh', 'Verification screens'), t('Khuôn mặt, câu hỏi của trợ lý AI, thông báo tạm giữ', 'Face check, the AI assistant’s questions, hold notice'));
  s += zone(214, 0, 354, 372, 'green', t('Lõi Innate (đội tự xây)', 'Innate core (built by the team)'));
  const sx = [226, 396], sw = 160;
  [[t('Người hay máy', 'Human or machine'), 'LightGBM'], [t('Chủ hay người khác', 'Owner or other'), 'LightGBM'], [t('Phát lại phiên cũ', 'Replayed session'), t('So khớp nhịp', 'Rhythm matching')], [t('Ngữ cảnh', 'Context'), t('Người nhận, số tiền', 'Recipient, amount')]].forEach((c, i) => { s += box(sx[i % 2], 40 + (i >> 1) * 60, sw, 52, 'plain', c[0], c[1]); });
  s += box(226, 176, 330, 78, 'plain', t('Ngân sách làm phiền', 'Friction budget'), t('Split conformal: ngưỡng riêng cho từng nhóm giao dịch', 'Split conformal: one threshold per transaction group'));
  s += box(226, 278, 330, 82, 'plain', t('Bộ định tuyến nguyên nhân', 'Cause router'), t('Luật tường minh: bình thường, người khác, bị dẫn dắt hay máy', 'Explicit rules: normal, someone else, coached or machine'));
  d += line('M391 152V175') + line('M391 254V277');
  s += zone(606, 0, 194, 372, 'blue', t('VNPT AI (gọi qua API)', 'VNPT AI (over APIs)'));
  [['eKYC', t('Liveness, Mask, Compare general', 'Liveness, Mask, Compare general')], [t('SmartBot nâng cao', 'Advanced SmartBot'), t('Hỏi khách, tra quy trình cho nhân viên', 'Asks customers, finds procedures for staff')], ['SmartVoice', t('Đọc câu hỏi khi khách bấm loa', 'Reads questions on tap')], ['vnSocial', t('Mở rộng: kịch bản lừa đảo mới', 'Extension: new scam scripts')]].forEach((c, i) => { s += box(618, 40 + i * 82, 170, 74, 'plain', c[0], c[1], i === 3 ? 'border-style:dashed' : ''); });
  // Bottom row: bank systems | staff | audit log
  s += zone(0, 430, 256, 120, 'plain', t('Hệ thống của ngân hàng', 'The bank’s systems'));
  s += `<div class="a m" style="left:12px;top:462px;width:232px">${t('<b style="color:#071A1C">Giữ quyền quyết định cuối</b> và thực hiện lệnh. Có thể gửi thêm điểm từ SIMO hay hệ thống chống gian lận sẵn có', '<b style="color:#071A1C">Keep the final decision</b> and execute the transfer. Can add scores from SIMO or an existing fraud engine')}</div>`;
  s += zone(306, 430, 230, 120, 'plain', t('Nhân viên chống gian lận', 'Fraud officers'));
  s += `<div class="a m" style="left:318px;top:462px;width:208px">${t('Hàng đợi hồ sơ: nguyên nhân, dòng thời gian, kết quả kiểm tra. Kết luận và gán nhãn', 'Case queue: cause, timeline, check results. They conclude and label the case')}</div>`;
  s += zone(586, 430, 214, 120, 'plain', t('Nhật ký và nhãn', 'Audit log and labels'));
  s += `<div class="a m" style="left:598px;top:462px;width:192px">${t('Ghi mọi bước để kiểm toán; nhãn dùng để hiệu chỉnh ngưỡng và mô hình', 'Every step is logged; labels recalibrate thresholds and models')}</div>`;
  d += line('M176 114H213') + line('M605 160H569', 'marker-start="url(#h)"');
  d += line('M260 372V401H200V429') + line('M421 372V429') + line('M536 495H585') + line('M88 430V373');
  d += line('M693 430V401H500V373', 'stroke-dasharray="5 4"');
  return page(H, s + svg(H, d) + num(195, 92, 1) + num(549, 18, 2) + num(587, 138, 3) + num(230, 401, 4) + num(421, 401, 5) + num(596, 401, 6));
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
  const phone = (x, h, body, foot = '') => `<div class="a" style="left:${x}px;top:0;width:236px;height:496px;border:6px solid ${ink};border-radius:28px;padding:16px 13px 14px;display:flex;flex-direction:column"><b style="font-size:15.5px">${h}</b>${body}<div style="margin-top:auto">${foot}</div></div>`;
  const btn = (x, p) => `<div style="text-align:center;border-radius:9px;padding:8px 4px;font-weight:700;font-size:13.5px;margin-top:8px;${p ? `background:${teal};color:#fff;border:1.5px solid ${teal}` : `border:1.5px solid ${teal};color:${teal}`}">${x}</div>`;
  const tx = `<div style="margin-top:10px;padding:9px 11px;font-size:13.5px;border:1.3px solid ${hair};border-radius:9px">${t('Bạn đang chuyển', 'You are sending')}<br><b style="font-size:19px">${t('48.000.000 đ', '48,000,000 VND')}</b><br>${t('cho <b>NGUYEN VAN A</b>, người nhận mới', 'to <b>NGUYEN VAN A</b>, a new recipient')}</div>`;
  const face = `<svg width="150" height="176" viewBox="0 0 150 176" style="display:block;margin:16px auto 10px"><defs><clipPath id="o"><ellipse cx="75" cy="88" rx="62" ry="80"/></clipPath></defs><g clip-path="url(#o)"><rect width="150" height="176" fill="#EDF4F2"/><path d="M14 176c4-34 28-44 61-44s57 10 61 44z" fill="#A9C2BD"/><rect x="62" y="108" width="26" height="34" rx="12" fill="#C2D5D1"/><ellipse cx="75" cy="82" rx="31" ry="38" fill="#D3E2DE"/><path d="M42 84c-4-36 14-50 33-50s37 14 33 50c-4-18-10-26-16-29-12 6-32 6-38 2-6 4-10 12-12 27z" fill="#7C9491"/></g><ellipse cx="75" cy="88" rx="62" ry="80" fill="none" stroke="#2E9E6B" stroke-width="4" stroke-dasharray="300 150" stroke-linecap="round"/></svg>`;
  const li = (a, b) => `<div style="display:grid;grid-template-columns:92px 1fr;gap:10px;border-top:1px solid ${hair};padding:7px 0;font-size:13.5px"><span class="m">${a}</span><b>${b}</b></div>`;
  return page(496, phone(0, t('Xác minh khuôn mặt', 'Face check'), `${tx}${face}<div class="m" style="text-align:center">${t('Nhìn thẳng. Chỉ tiếp tục nếu chính bạn muốn chuyển khoản này.', 'Look straight ahead. Continue only if you want to make this transfer.')}</div>`, btn(t('Không phải tôi chuyển', 'I did not start this')))
    + phone(248, t('Trợ lý AI của ngân hàng', 'The bank’s AI assistant'), `${bub(t('Tôi là trợ lý AI. Xin hỏi nhanh 2 câu trước khi chuyển 48 triệu cho người nhận mới. Bạn chuyển để làm gì?', 'I am an AI assistant. Two quick questions about this 48 million transfer. What is it for?'))}${bub(t('Cho con làm nhà', 'My son is building a house'), 1)}${bub(t('Số tài khoản này con bạn gửi, hay có người đọc qua điện thoại?', 'Did your son send this account number, or did someone read it on the phone?'))}${bub(t('Anh công an đọc cho tôi', 'A police officer read it to me'), 1)}${bub(t('Công an không yêu cầu chuyển tiền để điều tra. Hãy gác máy. Giao dịch đang được giữ lại.', 'Police never ask for transfers. Please hang up. The transfer is on hold.'))}`, btn(t('Gặp nhân viên', 'Talk to a person')))
    + `<div class="a" style="left:496px;top:0;width:304px;height:496px;border:1.3px solid ${hair};border-radius:14px;padding:16px;display:flex;flex-direction:column"><b style="font-size:15.5px">${t('Hồ sơ cho nhân viên', 'Case file for staff')}</b><div style="display:flex;gap:6px;margin:8px 0 10px;font-size:13.5px"><b style="background:${C.red[0]};border-radius:6px;padding:2px 8px">${t('Ưu tiên cao', 'High priority')}</b><b style="background:${C.amber[0]};border-radius:6px;padding:2px 8px">${t('Đang tạm giữ', 'On hold')}</b></div>
  ${li(t('Nguyên nhân', 'Cause'), t('Nghi bị dẫn dắt', 'Possibly coached'))}${li(t('Hành vi', 'Behaviour'), t('Đúng nhịp của chủ', 'Matches the owner'))}${li(t('Người nhận', 'Recipient'), t('Mới, lần đầu', 'New, first time'))}${li(t('Kịch bản', 'Script'), t('Giả danh công an', 'Police impersonation'))}${li(t('Câu trả lời', 'Answers'), t('Nói là cho con, nhưng người lạ đọc số tài khoản', 'Says it is for a son, but a stranger read out the number'))}
  <div style="background:${C.blue[0]};border-radius:9px;padding:10px 12px;font-size:13.5px;margin-top:6px"><b>SmartBot, ${t('quy trình mẫu mục 4.2', 'sample procedure 4.2')}</b><br>${t('Gọi khách qua số đã đăng ký. Không nhắc nội dung nghi ngờ khi khách còn giữ máy với người khác.', 'Call the registered number. Do not mention the suspicion while the customer is on another call.')}</div>
  <div style="margin-top:auto">${btn(t('Gọi khách', 'Call the customer'), 1)}<div style="display:flex;gap:8px"><div style="flex:1">${btn(t('Cho chuyển', 'Release'))}</div><div style="flex:1">${btn(t('Giữ tiếp', 'Keep hold'))}</div></div></div></div>`);
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 700 } });
  for (const [l, t] of [['vi', a => a], ['en', (a, e) => e]]) for (const [n, f] of Object.entries({ flow, arch, chart, ui })) {
    const g = f(t);
    await p.setContent(`<html lang="${l}"><meta charset="utf-8"><title>${n}</title><style>${css}</style><body>${g.html}`); await p.evaluate(() => document.fonts.ready);
    const bad = await p.evaluate(() => [...document.querySelectorAll('.b,.a')].filter(e => e.tagName === 'DIV' && (e.scrollHeight > e.clientHeight + 2 && e.style.height || e.scrollWidth > e.clientWidth + 2 && e.style.width)).map(e => e.textContent.trim().slice(0, 50)));
    if (bad.length) console.warn(`text overflows in ${n}-${l}:`, bad);
    await p.pdf({ path: `${OUT}/${n}-${l}.pdf`, width: `${W}px`, height: `${g.h}px`, printBackground: true, pageRanges: '1' });
  }
  await b.close();
})();
