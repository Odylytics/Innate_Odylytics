// Renders the proposal figures (vi + en) to OUT/fig-*.png. Usage: node tools/vnpt/figures.js OUT_DIR
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = path.resolve(process.argv[2] || 'fig'); fs.mkdirSync(OUT, { recursive: true });
const F = path.resolve(__dirname, '../fonts');
const b64 = f => fs.readFileSync(path.join(F, f)).toString('base64');
const css = `@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Regular.ttf')});font-weight:400}@font-face{font-family:M;src:url(data:font/ttf;base64,${b64('Manrope-Bold.ttf')});font-weight:700}
*{box-sizing:border-box;margin:0}body{font-family:M;color:#071A1C;background:#fff;font-size:15px;line-height:1.38}b{font-weight:700}
.box{border:1.5px solid #DDE8E5;border-radius:10px;padding:12px 14px;background:#fff}.mute{color:#48605f;font-size:13.5px}
.row{display:flex;gap:14px}.row>*{flex:1}.ar{text-align:center;color:#0F4F4C;font-size:18px;line-height:20px}`;
const ink = '#071A1C', teal = '#0F4F4C';

function flow(t) {
  const col = (bg, bd, h, see, chk, end) => `<div style="display:flex;flex-direction:column;gap:0">
   <div class="box" style="background:${bg};border-color:${bd};min-height:82px"><b>${h}</b><div class="mute">${see}</div></div><div class="ar">↓</div>
   <div class="box" style="min-height:104px"><b>${chk[0]}</b><div class="mute">${chk[1]}</div></div><div class="ar">↓</div>
   <div class="box" style="min-height:66px;background:#F5FBF9"><div class="mute" style="color:${ink}">${end}</div></div></div>`;
  return `<div style="width:800px;padding:6px">
  <div class="box" style="background:${teal};color:#fff;border:0;text-align:center"><b>${t('Khách bấm chuyển tiền. Innate chấm hành vi và ngữ cảnh trước khi tiền rời tài khoản', 'The customer confirms a transfer. Innate scores behaviour and context before the money leaves')}</b></div>
  <div class="ar">↓</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
  ${col('#E9F9F3', '#11B88F', t('Bình thường', 'Normal'), t('Đúng nhịp của chủ tài khoản', 'Matches the owner’s rhythm'), [t('Không hỏi gì', 'No question'), t('Khách không thấy bước nào thêm', 'The customer sees no extra step')], t('Chuyển ngay', 'Transfer goes through'))}
  ${col('#FFF6E2', '#F5B941', t('Nghi người khác', 'Someone else?'), t('Là người thật nhưng khác thói quen chủ', 'Human, but unlike the owner’s habit'), ['VNPT eKYC', t('Liveness + so khớp khuôn mặt, kèm số tiền và người nhận trên màn hình', 'Liveness + face match, with the amount and recipient on screen')], t('Khớp: chuyển. Không khớp: tạm giữ', 'Match: transfer. No match: hold'))}
  ${col('#FFF6E2', '#F5B941', t('Nghi bị dẫn dắt', 'Being coached?'), t('Đúng chủ nhưng giống kịch bản lừa đảo', 'The owner, but the context fits a scam script'), ['VNPT SmartBot', t('Hỏi 2–3 câu như giao dịch viên, đối chiếu kịch bản lừa đảo đã duyệt', 'Asks 2–3 questions like a teller, checks approved scam scripts')], t('Ổn: chuyển. Đáng ngờ: chờ và chuyển nhân viên', 'Fine: transfer. If not: wait, then staff'))}
  ${col('#FFECE9', '#FF7A6B', t('Nghi máy điều khiển', 'A machine?'), t('Nhịp quá đều, phát lại, chữ điền không qua phím', 'Too regular, replayed, text set without keys'), [t('Tạm giữ', 'Hold'), t('Xác minh qua kênh khác, không dùng chiếc máy đang nghi ngờ', 'Verify on another channel, not on the suspect phone')], t('Hồ sơ chuyển thẳng cho nhân viên', 'Case goes straight to staff'))}
  </div><div class="ar">↓</div>
  <div class="box" style="text-align:center;border-color:${teal}"><b>${t('Nhân viên chống gian lận quyết định', 'A fraud officer decides')}</b> <span class="mute">${t('với hồ sơ có lý do; kết luận trở thành nhãn để hiệu chỉnh mô hình', 'with an explained case file; the verdict becomes a label for recalibration')}</span></div></div>`;
}
function arch(t) {
  const sec = (h, items, bg = '#fff', bd = '#DDE8E5') => `<div class="box" style="background:${bg};border-color:${bd};flex:1"><b>${h}</b>${items.map(i => `<div class="mute" style="margin-top:6px;padding-top:6px;border-top:1px solid #DDE8E5"><b style="color:${ink}">${i[0]}</b><br>${i[1]}</div>`).join('')}</div>`;
  const h = `<div style="align-self:center;flex:0 0 26px;text-align:center;font-size:22px;color:${teal}">→</div>`;
  return `<div style="width:800px;padding:6px"><div style="display:flex;align-items:stretch">
  ${sec(t('1. App ngân hàng / ví', '1. Bank / wallet app'), [['Innate SDK', t('Thời điểm, tọa độ chạm, kiểu nhập. Không gửi nội dung', 'Timing, touch position, input kind. No content sent')], [t('Màn hình xác minh', 'Verification screens'), t('Khuôn mặt, câu hỏi, thông báo', 'Face, questions, notices')]])}${h}
  ${sec(t('2. Innate (lõi tự xây)', '2. Innate (own core)'), [[t('Bốn bộ chấm', 'Four scorers'), t('Người/máy, chủ/người khác, phát lại, ngữ cảnh', 'Human/machine, owner/other, replay, context')], [t('Ngân sách làm phiền', 'Friction budget'), t('Ngưỡng hiệu chỉnh theo từng nhóm giao dịch', 'Threshold calibrated per transaction group')], [t('Bộ định tuyến nguyên nhân', 'Cause router'), t('Luật tường minh, chọn bước kiểm tra', 'Explicit rules choose the next check')]], '#E9F9F3', '#11B88F')}${h}
  ${sec('3. VNPT AI', [['eKYC', t('Liveness, Mask, Compare general: chuyển tiền, mở khóa, đặt lại PIN', 'Liveness, Mask, Compare general: transfers, unlocking, PIN reset')], [t('SmartBot nâng cao', 'Advanced SmartBot'), t('Hội thoại với khách; hỏi đáp trên quy trình nội bộ', 'Customer dialogue; Q&A over internal procedures')], ['SmartVoice', t('Đọc câu hỏi khi khách bấm nút loa', 'Reads questions when the customer taps the speaker')], ['vnSocial', t('Mở rộng: theo dõi kịch bản lừa đảo mới', 'Extension: follows new scam scripts')]], '#EEF5FF', '#9DBCE8')}${h}
  ${sec(t('4. Nhân viên', '4. Staff'), [[t('Hàng đợi hồ sơ', 'Case queue'), t('Lý do, dòng thời gian, kết quả kiểm tra', 'Reasons, timeline, check results')], [t('Quyết định + nhãn', 'Decision + label'), t('Nhật ký kiểm toán', 'Audit log')]])}
  </div>
  <div class="box" style="margin-top:12px;background:#F5FBF9"><b>${t('Hệ thống của ngân hàng giữ quyền quyết định cuối', 'The bank’s systems keep the final decision')}</b> <span class="mute">${t('Innate trả về khuyến nghị và lý do qua API trước bước trừ tiền. Có thể nhận thêm điểm từ SIMO, hệ thống chống gian lận sẵn có hoặc BioCatch như một tín hiệu đầu vào.', 'Innate returns a recommendation and reasons over an API before the debit. Scores from SIMO, an existing fraud engine or BioCatch can be added as input signals.')}</span></div></div>`;
}
function chart(t) {
  const rows = [[t('Luật cũ, một ngưỡng chung', 'Old rule, one threshold'), 45, 96], [t('Ngân sách 20%', 'Budget 20%'), 20, 80], [t('Ngân sách 15%', 'Budget 15%'), 15, 73], [t('Ngân sách 10%', 'Budget 10%'), 10, 66], [t('Ngân sách 5%', 'Budget 5%'), 5, 48]];
  const p = (h, i, c) => `<div style="flex:1"><b>${h}</b>${rows.map(r => `<div style="height:34px;display:flex;align-items:center;margin-top:6px"><div style="width:${r[i] * 1.9}px;height:20px;background:${c};border-radius:0 4px 4px 0"></div><span style="margin-left:8px"><b>${r[i]}%</b></span></div>`).join('')}</div>`;
  return `<div style="width:800px;padding:8px;display:flex;gap:18px"><div style="width:190px"><b>&nbsp;</b>${rows.map(r => `<div style="height:34px;margin-top:6px;display:flex;align-items:center;justify-content:flex-end;text-align:right">${r[0]}</div>`).join('')}</div>
  ${p(t('Chủ thật bị hỏi (thấp là tốt)', 'Owners interrupted (low is good)'), 1, '#8FA5A3')}${p(t('Người lạ bị chặn lại (cao là tốt)', 'Strangers stopped (high is good)'), 2, '#0E8C6E')}</div>`;
}
function ui(t) {
  const bub = (x, me) => `<div style="max-width:88%;${me ? 'margin-left:auto;background:#0F4F4C;color:#fff' : 'background:#EDF4F2'};border-radius:12px;padding:8px 11px;font-size:13.5px;margin-top:8px">${x}</div>`;
  const phone = (h, body) => `<div style="flex:0 0 238px;border:7px solid ${ink};border-radius:28px;padding:16px 13px;height:500px;position:relative"><b style="font-size:15.5px">${h}</b>${body}</div>`;
  const btn = (x, p) => `<div style="text-align:center;border-radius:9px;padding:9px;font-weight:700;font-size:13.5px;margin-top:8px;${p ? `background:${teal};color:#fff` : `border:1.5px solid ${teal};color:${teal}`}">${x}</div>`;
  const tx = `<div class="box" style="margin-top:10px;padding:9px 11px;font-size:13.5px">${t('Bạn đang chuyển', 'You are sending')}<br><b style="font-size:19px">${t('48.000.000 đ', '48,000,000 VND')}</b><br>${t('cho <b>NGUYEN VAN A</b>, người nhận mới', 'to <b>NGUYEN VAN A</b>, a new recipient')}</div>`;
  const li = (a, b) => `<div style="display:flex;justify-content:space-between;gap:10px;border-top:1px solid #DDE8E5;padding:7px 0;font-size:13.5px"><span class="mute">${a}</span><b style="text-align:right">${b}</b></div>`;
  return `<div style="width:800px;padding:6px;display:flex;gap:12px">
  ${phone(t('Xác minh khuôn mặt', 'Face check'), `${tx}<div style="margin:14px auto;width:128px;height:160px;border:3px dashed #11B88F;border-radius:50%;"></div><div class="mute" style="text-align:center">${t('Chỉ tiếp tục nếu chính bạn muốn chuyển khoản này.', 'Continue only if you want to make this transfer.')}</div>${btn(t('Tôi không thực hiện giao dịch này', 'I did not start this transfer'))}`)}
  ${phone(t('Trợ lý AI của ngân hàng', 'The bank’s AI assistant'), `${bub(t('Tôi là trợ lý AI. Tôi hỏi nhanh 2 câu trước khi chuyển 48 triệu cho người nhận mới. Bạn chuyển để làm gì?', 'I am an AI assistant. Two quick questions before 48 million goes to a new recipient. What is it for?'))}${bub(t('Cho con làm nhà', 'My son is building a house'), 1)}${bub(t('Số tài khoản này con bạn gửi, hay có người đọc cho bạn qua điện thoại?', 'Did your son send this account number, or did someone read it to you on the phone?'))}${bub(t('Anh công an đọc cho tôi', 'A police officer read it to me'), 1)}${bub(t('Công an không yêu cầu chuyển tiền để điều tra. Hãy gác máy. Giao dịch đang được giữ lại.', 'The police never ask for transfers in an investigation. Please hang up. The transfer is on hold.'))}`)}
  <div class="box" style="flex:1;height:500px;padding:16px"><b style="font-size:15.5px">${t('Hồ sơ cho nhân viên', 'Case file for staff')}</b><div class="mute">${t('Mức ưu tiên: cao. Đang tạm giữ', 'Priority: high. On hold')}</div><div style="height:8px"></div>
  ${li(t('Nguyên nhân nghi ngờ', 'Suspected cause'), t('Bị dẫn dắt', 'Being coached'))}${li(t('Hành vi', 'Behaviour'), t('Đúng nhịp của chủ', 'Matches the owner'))}${li(t('Người nhận', 'Recipient'), t('Mới, lần đầu', 'New, first time'))}${li(t('Kịch bản khớp', 'Matching script'), t('Giả danh công an', 'Police impersonation'))}${li(t('Câu trả lời', 'Answers'), t('Mâu thuẫn về nguồn số tài khoản', 'Conflict on where the number came from'))}
  <div style="background:#EEF5FF;border-radius:9px;padding:10px 12px;font-size:13.5px;margin-top:8px"><b>SmartBot</b><br>${t('Theo quy trình nội bộ, mục 4.2: gọi khách qua số đã đăng ký, không nhắc nội dung nghi ngờ khi khách còn giữ máy với người khác.', 'Internal procedure 4.2: call the registered number; do not discuss the suspicion while the customer is on another call.')}</div>
  <div style="display:flex;gap:8px"><div style="flex:1">${btn(t('Gọi khách', 'Call customer'), 1)}</div><div style="flex:1">${btn(t('Cho chuyển', 'Release'))}</div><div style="flex:1">${btn(t('Giữ tiếp', 'Keep hold'))}</div></div></div></div>`;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1120, height: 900 } });
  for (const [l, t] of [['vi', a => a], ['en', (a, e) => e]]) for (const [n, f] of Object.entries({ flow, arch, chart, ui })) {
    await p.setContent(`<html lang="${l}"><meta charset="utf-8"><style>${css}</style><body><div id="r" style="display:inline-block">${f(t)}</div>`); await p.evaluate(() => document.fonts.ready);
    await p.locator('#r').screenshot({ path: `${OUT}/${n}-${l}.png` });
  }
  await b.close();
})();
