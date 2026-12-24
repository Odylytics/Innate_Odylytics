// Builds the VNPT AI Hackathon round-1 proposal (vi + en) as .docx and .tex from one text. Usage: node tools/vnpt/build_proposal.js FIG_DIR DOCX_DIR TEX_DIR
const fs = require('fs'), path = require('path'); const D = require('docx');
const [FIG, OUT, TEX] = process.argv.slice(2, 5).map(p => path.resolve(p));
const W = 9638, FONT = 'Arial', INK = '071A1C', TEAL = '0F4F4C', LINE = 'C9D8D5';
// Reference links: the visible domain or id is a hyperlink to the exact page
const LINKS = {
  "10.1111/lcrp.12088": "https://doi.org/10.1111/lcrp.12088",
  "10.1111/lcrp.12115": "https://doi.org/10.1111/lcrp.12115",
  "10.1109/SP.2017.39": "https://doi.org/10.1109/SP.2017.39",
  "10.1109/ICNP.2014.43": "https://doi.org/10.1109/ICNP.2014.43",
  "10.1145/2702123.2702252": "https://doi.org/10.1145/2702123.2702252",
  "10.1109/DSN.2009.5270346": "https://doi.org/10.1109/DSN.2009.5270346",
  "bocongan.gov.vn": "https://bocongan.gov.vn/bai-viet/ha-tinh-cong-an-xa-kip-thoi-ngan-chan-vu-lua-dao-bao-toan-921-trieu-dong-cho-nguoi-dan-1793759617",
  "doisongphapluat.com.vn": "https://doisongphapluat.com.vn/khach-rut-921-trieu-dong-de-cho-con-lam-nha-nhan-vien-ngan-hang-kip-thoi-bao-cong-an-ngan-chan-lua-dao-a737410.html",
  "thoibaonganhang.vn": "https://thoibaonganhang.vn/quy-dinh-ve-an-toan-quan-ly-rui-ro-doi-voi-viec-ung-dung-ai-trong-ngan-hang-188595.html",
  "vietnamplus.vn": "https://www.vietnamplus.vn/ngan-hang-nha-nuoc-dat-nhieu-yeu-cau-khi-ngan-hang-ung-dung-ai-pv-post1140808.vnp",
  "cafef.vn": "https://cafef.vn/nam-2025-thiet-hai-do-lua-dao-truc-tuyen-o-viet-nam-uoc-tinh-tren-6000-ty-dong-18826010807091841.chn",
  "baoxaydung.vn": "https://baoxaydung.vn/hon-89-trieu-luot-giao-dich-ngan-hang-bi-nghi-ngo-lua-dao-192261223124447126.htm",
  "baochinhphu.vn": "https://baochinhphu.vn/du-bao-nam-2026-muc-do-tinh-vi-cua-cac-hinh-thuc-lua-dao-truc-tuyen-se-tang-102260107101756364.htm",
  "luatvietnam.vn": "https://luatvietnam.vn/tai-chinh/van-ban-hop-nhat-25-vbhn-nhnn-2026-quy-dinh-an-toan-bao-mat-dich-vu-truc-tuyen-nganh-ngan-hang-431744-d5.html",
  "vnbusiness.vn": "https://vnbusiness.vn/lai-suat-tiet-kiem-tang-nguoi-dan-khong-con-muon-de-tien-trong-tai-khoan-thanh-toan.html",
  "soha.vn": "https://soha.vn/ngan-hang-nha-nuoc-cong-bo-so-tien-nguoi-dan-de-trong-tai-khoan-ngan-hang-198261209092359189.htm",
  "tapchinganhang.gov.vn": "https://tapchinganhang.gov.vn/phat-trien-thi-truong-vi-dien-tu-gop-phan-thuc-day-thanh-toan-so-va-chuyen-doi-so-16719.html",
  "congthuong.vn": "https://congthuong.vn/dich-vu-tien-di-dong-duoc-chuan-hoa-bang-nghi-dinh-moi-437992.html",
  "vietnamfinance.vn": "https://vietnamfinance.vn/chinh-thuc-tang-han-muc-giao-dich-mobile-money-len-100-trieu-moi-thang-d138429.html",
  "idtechwire.com": "https://idtechwire.com/visa-completes-2-4-billion-acquisition-of-biocatch/",
  "financemagnates.com": "https://financemagnates.com/fintech/payments/visa-completes-24-billion-biocatch-deal-to-fight-ai-fraud",
  "corporate.visa.com": "https://corporate.visa.com/en/sites/visa-perspectives/newsroom/visa-completes-biocatch-acquisition.html",
  "feedzai.com": "https://www.feedzai.com/solutions/scam-prevention/",
  "globenewswire.com": "https://www.globenewswire.com/news-release/2025/03/11/3040845/0/en/Feedzai-Launches-ScamAlert-New-GenAI-Agent-to-Detect-and-Prevent-Scams.html",
  "biocatch.com": "https://www.biocatch.com/social-engineering-scam-detection",
  "threatfabric.com": "https://threatfabric.com/frs",
  "visa.com.vn": "https://www.visa.com.vn/vi_VN/about-visa/newsroom/press-releases/nr-vn-251212.html",
  "global.vnpt.vn": "https://global.vnpt.vn/en/industries/banking-fintech",
  "CeDEx Discussion Paper 2023-08": "https://www.nottingham.ac.uk/cedex/documents/papers/cedex-discussion-paper-2023-08.pdf",
  "10.1109/TDSC.2026.3667918": "https://doi.org/10.1109/TDSC.2026.3667918",
  "arXiv:2208.02814": "https://arxiv.org/abs/2208.02814",
  "arXiv:2201.10606": "https://arxiv.org/abs/2201.10606",
  "arXiv:2608.30038": "https://arxiv.org/abs/2608.30038",
  "arXiv:2607.11707": "https://arxiv.org/abs/2607.11707",
  "github.com/NguyenVuAnNhan/FIDES": "https://github.com/NguyenVuAnNhan/FIDES"
};
// LaTeX backend: same helpers as the docx ones, returning strings (layout lives in vnpt-ai-hackathon/latex/innate.sty)
const esc = s => s.replace(/[\\{}#$%&_~^]/g, c => ({ '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' }[c] || '\\' + c));
const tx = s => esc(s).split('**').map((x, i) => i % 2 ? `\\textbf{${x}}` : x).join('').replace(/\[(\d+)\]/g, '\\cite{r$1}');
const texBackend = (lang, T) => {
  let fn = 0;
  const list = (env, a) => `\\begin{${env}}\n${a.map(x => `  \\item ${tx(x)}`).join('\n')}\n\\end{${env}}\n`;
  return {
    Head: (t, sub, team) => [`\\includegraphics[height=8mm]{lockup-ink}\\par\\vspace{6pt}\n{\\bfseries\\fontsize{21}{26}\\selectfont ${tx(t)}\\par}\n${tx(sub)}\n\n${tx(team)}\n`],
    H1: s => `\\Needspace{14\\baselineskip}\n\\section{${tx(s)}}`, H2: s => `\\Needspace{8\\baselineskip}\n\\subsection{${tx(s)}}`,
    P: (s, o = {}) => (o.keepNext ? '\\Needspace{8\\baselineskip}\n' : '') + (o.size ? `{\\notefont ${tx(s)}\\par}` : tx(s)) + (o.keepNext ? '\\nopagebreak\n' : '\n'),
    N: a => [list('enumerate', a)], B: a => [list('itemize', a)],
    Tb: (ws, rows, o = {}) => {
      const sum = ws.reduce((a, b) => a + b), cols = ws.map((w, j) => `${o.center && j ? 'C' : 'L'}{${(w / sum).toFixed(4)}}`).join('');
      const row = r => r.map(tx).join(' & ');
      return [`{\\tablefont\n\\begin{longtable}{${cols}}\n\\rowcolor{teal}${rows[0].map(c => `\\headcell{${tx(c)}}`).join(' & ')} \\\\\n\\endhead\n${rows.slice(1).map(row).join(' \\\\ \\hline\n')} \\\\\n\\end{longtable}}\n`];
    },
    Img: (n, c, alt) => [`\\fig{${n}-${lang}}{${tx(alt)}}{\\textbf{${T('Hình', 'Figure')} ${++fn}.} ${tx(c)}}\n`],
    Refs: a => [`\\begin{thebibliography}{${a.length}}\n${a.map((s, i) => `\\bibitem{r${i + 1}} ${s.split(LINK_RE).filter(Boolean).map(x => LINKS[x] ? `\\weblink{${LINKS[x].replace(/[%#]/g, '\\$&')}}{${esc(x)}}` : esc(x)).join('')}`).join('\n')}\n\\end{thebibliography}\n`],
  };
};
const LINK_RE = new RegExp('(' + Object.keys(LINKS).sort((a, b) => b.length - a.length).map(k => k.replace(/[.\/]/g, '\\$&')).join('|') + ')');
const refRuns = s => s.split(LINK_RE).filter(Boolean).map(x => LINKS[x] ? new D.ExternalHyperlink({ link: LINKS[x], children: [new D.TextRun({ text: x, size: 18, color: TEAL, underline: {} })] }) : new D.TextRun({ text: x, size: 18 }));
for (const [lang, T] of [['vi', a => a], ['en', (a, e) => e]]) {
  // inline markup: **bold**; [n] citations stay as text
  const runs = (s, o = {}) => s.split('**').map((x, i) => new D.TextRun({ text: x, bold: i % 2 === 1 || o.bold, size: o.size, color: o.color }));
  const P = (s, o = {}) => new D.Paragraph({ children: runs(s, o), spacing: { after: o.after ?? 120, line: 276 }, keepNext: o.keepNext });
  const H1 = s => new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun(s)] });
  const H2 = s => new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [new D.TextRun(s)] });
  const N = (a, ref) => a.map(s => new D.Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(s), spacing: { after: 70, line: 269 } }));
  const B = a => N(a, 'b');
  const bd = { style: D.BorderStyle.SINGLE, size: 4, color: LINE };
  const Tb = (ws, rows, o = {}) => {
    const sum = ws.reduce((a, b) => a + b); const cw = ws.map(w => Math.floor(w / sum * W)); cw[0] += W - cw.reduce((a, b) => a + b);
    return [new D.Table({ width: { size: W, type: D.WidthType.DXA }, columnWidths: cw, rows: rows.map((r, i) => new D.TableRow({ tableHeader: i === 0, cantSplit: true, children: r.map((c, j) => new D.TableCell({
      width: { size: cw[j], type: D.WidthType.DXA }, borders: { top: bd, bottom: bd, left: bd, right: bd }, margins: { top: 60, bottom: 60, left: 100, right: 100 }, verticalAlign: D.VerticalAlign.CENTER,
      shading: i === 0 ? { type: D.ShadingType.CLEAR, fill: TEAL } : undefined,
      children: [new D.Paragraph({ children: runs(c, { size: 19, bold: i === 0, color: i === 0 ? 'FFFFFF' : undefined }), alignment: o.center && j > 0 ? D.AlignmentType.CENTER : undefined, keepNext: i < rows.length - 1 && rows.length < 13 })] })) })) }), new D.Paragraph({ spacing: { after: 0, line: 160, lineRule: D.LineRuleType.EXACT } })];
  };
  let fn = 0;
  const YES = T('Có', 'Yes'), PART = T('Một phần', 'Partly');
  const Img = (n, c, alt) => {
    const f = fs.readFileSync(`${FIG}/${n}-${lang}.png`), w = f.readUInt32BE(16), h = f.readUInt32BE(20), pw = 640;
    return [new D.Paragraph({ keepNext: true, spacing: { before: 80, after: 80 }, children: [new D.ImageRun({ type: 'png', data: f, transformation: { width: pw, height: Math.round(pw * h / w) }, altText: { title: n, name: n, description: alt } })] }),
      P(`**${T('Hình', 'Figure')} ${++fn}.** ${c}`, { size: 19, after: 180 })];
  };
  const logo = fs.readFileSync(path.join(__dirname, '../assets/lockup-ink.png'));
  const Head = (t, sub, team) => [
    new D.Paragraph({ children: [new D.ImageRun({ type: 'png', data: logo, transformation: { width: 151, height: 30 }, altText: { title: 'Innate', name: 'Innate', description: 'Innate logo' } })], spacing: { after: 200 } }),
    new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: [new D.TextRun(t)] }), P(sub, { after: 40 }), P(team, { after: 200 })];
  const Refs = a => a.map(s => new D.Paragraph({ numbering: { reference: 'ref', level: 0 }, children: refRuns(s), spacing: { after: 40 } }));

  // The proposal text. Edit here only: both the docx and the LaTeX come from it.
  const build = ({ Head, H1, H2, P, N, B, Tb, Img, Refs }) => [
    ...Head(T('Innate: giao dịch viên AI cho kênh số', 'Innate: the AI teller for digital banking'),
      T('Hồ sơ ý tưởng Vòng 1, VNPT AI Hackathon 2026. Track 1 The Dreamer, đề bài 01 (BFSI): quản trị rủi ro và trải nghiệm khách hàng.', 'Round 1 idea proposal, VNPT AI Hackathon 2026. Track 1 The Dreamer, brief 01 (BFSI): risk management and customer experience.'),
      T('Đội Odylytics: Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran', 'Team Odylytics: Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran')),

    H1(T('Tóm tắt', 'Summary')),
    P(T('Ngày 2/11/2026, một phụ nữ 64 tuổi ở Hà Tĩnh đến ngân hàng rút 921 triệu đồng theo lời kẻ giả danh cán bộ. Kẻ lừa đảo đã dặn trước: nếu bị hỏi, hãy nói “chuyển cho con làm nhà”. Giao dịch viên thấy bà có biểu hiện bất thường, báo công an, và giữ lại được toàn bộ số tiền [1]. **Trên app ngân hàng không có giao dịch viên nào để nhận ra điều đó.**',
      'On 2 November 2026 a 64-year-old woman in Ha Tinh went to her bank to withdraw 921 million VND for a caller posing as an official. The scammer had coached her: if asked, say it is “for my son to build a house”. The teller noticed that something was wrong, called the police, and all of the money was saved [1]. **A banking app has no teller to notice.**')),
    P(T('Innate đưa ba việc của người giao dịch viên lên kênh số: **quan sát** cách khách thao tác, **xác minh** đúng người bằng VNPT eKYC, và **hỏi** đúng câu bằng VNPT SmartBot. Trường hợp khó được chuyển cho nhân viên cùng một hồ sơ có lý do rõ ràng.',
      'Innate brings three things a teller does to the digital channel: it **observes** how the customer interacts, **verifies** the person with VNPT eKYC, and **asks** the right question with VNPT SmartBot. Hard cases go to staff with a file that explains why.')),
    ...B([
      T('**Điểm mới:** tìm nguyên nhân nghi ngờ trước, rồi mới chọn cách kiểm tra. Khuôn mặt chặn được người lạ, nhưng không bảo vệ được chủ tài khoản đang bị lừa.', '**What is new:** find the cause of suspicion first, then choose the check. A face check stops a stranger; it does not protect an owner who is being deceived.'),
      T('**Bằng chứng đã có:** thử trên 97 người thật. Khi ngân hàng chấp nhận hỏi thêm 15% giao dịch hợp lệ trong nhóm cần kiểm tra, Innate chặn lại 73% phiên của người lạ biết đúng PIN.', '**Evidence so far:** tested on 97 real people. If the bank accepts interrupting 15% of genuine transfers in the group being checked, Innate stops 73% of sessions by strangers who know the PIN.'),
      T('**Thời điểm:** Thông tư 53/2026/TT-NHNN về rủi ro AI trong ngân hàng có hiệu lực từ 15/11/2026 [2]. Innate được thiết kế để con người giữ quyết định cuối.', '**Why now:** State Bank Circular 53/2026/TT-NHNN on AI risk in banking took effect on 15 November 2026 [2]. Innate is designed so that people keep the final decision.'),
    ]),
    P(T('**Hồ sơ trả lời các tiêu chí ở đâu**', '**Where each criterion is answered**'), { keepNext: true }),
    ...Tb([52, 14, 34], [[T('Tiêu chí Vòng 1', 'Round 1 criterion'), T('Điểm', 'Points'), T('Mục', 'Section')],
      [T('1. Tính phù hợp', '1. Relevance'), '20', T('Mục 1', 'Section 1')],
      [T('2. Giá trị đề xuất và tiềm năng ứng dụng', '2. Value and application potential'), '15', T('Mục 2 và 3', 'Sections 2 and 3')],
      [T('3. Tính đổi mới sáng tạo', '3. Innovation'), '15', T('Mục 4', 'Section 4')],
      [T('4. Tính phù hợp của phương pháp AI', '4. Suitability of the AI method'), '25', T('Mục 5', 'Section 5')],
      [T('5. Thiết kế và kiến trúc giải pháp', '5. Solution design and architecture'), '15', T('Mục 2 và 6', 'Sections 2 and 6')],
      [T('6. Tính khả thi và quản trị rủi ro', '6. Feasibility and risk management'), '10', T('Mục 7', 'Section 7')]]),

    H1(T('1. Vấn đề: đúng PIN, đúng máy, nhưng tiền vẫn mất', '1. The problem: right PIN, right phone, money still gone')),
    H2(T('Bối cảnh và mức độ ảnh hưởng', 'Context and scale')),
    ...B([
      T('Lừa đảo trực tuyến gây thiệt hại ước tính trên **6.000 tỷ đồng** trong 11 tháng đầu năm 2025, theo Bộ Công an [3].', 'Online scams caused more than an estimated **6 trillion VND** in losses in the first 11 months of 2025, according to the Ministry of Public Security [3].'),
      T('Đến 20/12/2026, hệ thống SIMO của Ngân hàng Nhà nước (NHNN) đã cảnh báo hơn **8,9 triệu lượt** khách; 3,6 triệu lượt dừng hoặc hủy giao dịch, trị giá trên 11,9 nghìn tỷ đồng [4]. Khoảng 60% lượt cảnh báo còn lại không dẫn tới việc dừng, trong đó có cả giao dịch hợp lệ.', 'By 20 December 2026 the State Bank’s SIMO system had issued more than **8.9 million** warnings; 3.6 million led customers to stop or cancel, worth over 11.9 trillion VND [4]. The other 60% or so did not lead to a stop, and these include legitimate transfers.'),
      T('Mạo danh công an là hình thức phổ biến nhất năm 2025 trong khảo sát 60.300 người dùng của Hiệp hội An ninh mạng quốc gia. Chỉ **32%** nạn nhân trình báo [5].', 'Police impersonation was the most common scam of 2025 in the National Cybersecurity Association’s survey of 60,300 users. Only **32%** of victims reported it [5].'),
    ]),
    P(T('Các con số trên tính cả nhiều loại lừa đảo. Chúng tôi chưa tìm thấy thống kê công khai tách riêng phần do chiếm quyền thiết bị hay do người khác biết PIN, nên không dùng chúng làm quy mô mà Innate chặn được.', 'These figures cover many kinds of scam. We found no public split for device takeover or PIN theft, so we do not present them as the amount Innate can stop.')),
    H2(T('Nguyên nhân gốc: ba tình huống khác nhau bị xử lý như một', 'Root cause: three different situations treated as one')),
    ...Tb([22, 39, 39], [[T('Tình huống', 'Situation'), T('Vì sao lọt qua lớp hiện có', 'Why it passes today’s checks'), T('Điều cần làm', 'What is needed')],
      [T('**Máy bị điều khiển**', '**Remote-controlled phone**'), T('Mã độc đọc màn hình, dùng đúng PIN và OTP trên đúng máy [6]', 'Malware reads the screen and uses the right PIN and OTP on the right phone [6]'), T('Giữ lại, xác minh ở kênh khác', 'Hold, verify on another channel')],
      [T('**Người khác biết PIN**', '**Someone who knows the PIN**'), T('PIN và thiết bị đều đúng', 'PIN and device are both right'), T('Kiểm tra khuôn mặt', 'Check the face')],
      [T('**Chủ tài khoản bị dẫn dắt**', '**Owner coached by a scammer**'), T('Mọi thứ đều đúng, kể cả khuôn mặt', 'Everything is right, including the face'), T('Hỏi, ngắt mạch thao túng, có người hỗ trợ', 'Ask, break the manipulation, bring in a person')]]),
    P(T('Xác thực sinh trắc học đã bắt buộc khi khách cá nhân chuyển trên 10 triệu đồng mỗi lần, hoặc khi tổng trong ngày vượt 20 triệu đồng [7]. Khoảng trống còn lại là giao dịch dưới ngưỡng, và trường hợp thứ ba ở mọi mức tiền.', 'Biometric checks are already required when an individual sends more than 10 million VND in one transfer, or more than 20 million in a day [7]. The gap is transfers below that level, and the third situation at any amount.')),
    H2(T('Đối tượng mục tiêu', 'Target users')),
    ...Tb([27, 37, 36], [[T('Đối tượng', 'Who'), T('Đặc điểm và bối cảnh', 'Context'), T('Nhu cầu', 'Need')],
      [T('**Khối rủi ro của ngân hàng, ví** (người mua)', '**Bank and wallet risk teams** (buyer)'), T('Chịu yêu cầu của NHNN về cảnh báo gian lận và về rủi ro AI', 'Must meet State Bank rules on fraud warnings and on AI risk'), T('Giảm tổn thất mà vẫn kiểm soát được số khách bị hỏi', 'Cut losses while controlling how many customers are interrupted')],
      [T('**Nhân viên chống gian lận** (người dùng hằng ngày)', '**Fraud officers** (daily users)'), T('Phải quyết định nhanh từ dữ liệu rời rạc', 'Must decide fast from scattered data'), T('Một hồ sơ gọn, có lý do và quy trình cần làm', 'One short file with reasons and the procedure to follow')],
      [T('**Khách hàng cá nhân** (người được bảo vệ)', '**Retail customers** (protected)'), T('Người lớn tuổi, người dùng ví và Mobile Money có thể bị thúc ép qua điện thoại', 'Older people and wallet or Mobile Money users can be pressured by phone'), T('Không bị làm phiền khi bình thường, được giúp khi bị lừa', 'No friction normally, help when being deceived')]]),
    P(T('Căn cứ hiện nay là số liệu công bố và nghiên cứu. Trước Vòng 2, đội sẽ phỏng vấn tối thiểu 5 nhân viên rủi ro hoặc giao dịch viên và 15 khách hàng, trong đó có người trên 55 tuổi, để kiểm tra ba giả định: tình huống nào tốn công nhất, mức làm phiền chấp nhận được, và khách có chịu trả lời trợ lý AI không.', 'Today’s evidence is published data and research. Before Round 2 the team will interview at least 5 risk officers or tellers and 15 customers, including people over 55, to test three assumptions: which situation costs the most effort, how much friction is acceptable, and whether customers will answer an AI assistant.')),

    H1(T('2. Giải pháp', '2. The solution')),
    P(T('Innate chạy ngay trước bước trừ tiền. Phần lớn khách không thấy gì khác. Khi có nghi ngờ, hệ thống xác định nguyên nhân có khả năng nhất và chọn một bước kiểm tra tương ứng.', 'Innate runs just before the debit. Most customers notice nothing. When something looks wrong, it works out the most likely cause and chooses one matching check.')),
    ...Img('flow', T('Luồng nghiệp vụ. Nguyên nhân nghi ngờ quyết định bước kiểm tra.', 'Business flow. The suspected cause decides the check.'), T('Bốn nhánh xử lý: bình thường, nghi người khác, nghi bị dẫn dắt, nghi máy điều khiển', 'Four paths: normal, someone else, being coached, a machine')),
    P(T('**Khi mở khóa tài khoản và đặt lại PIN**, Innate cũng dùng VNPT eKYC: khuôn mặt sống phải khớp ảnh đăng ký. Bản hiện tại chỉ dùng mã gửi qua email, nên ai chiếm được email có thể đặt lại PIN. Khách chưa có ảnh đăng ký hoặc không khớp được chuyển cho nhân viên.', '**Unlocking an account and resetting the PIN** also go through VNPT eKYC: a live face must match the enrolment photo. Today’s version relies on an emailed code, so whoever takes over the email can reset the PIN. Customers without an enrolment photo, or who do not match, go to staff.')),
    H2(T('Hội thoại dành cho người đã bị dặn cách trả lời', 'A dialogue for people who have been told what to say')),
    P(T('Câu hỏi “chuyển để làm gì?” là chưa đủ, vì kẻ lừa đảo đã chuẩn bị sẵn câu trả lời. Innate áp dụng ba nguyên tắc:', 'Asking “what is this for?” is not enough, because the scammer has prepared the answer. Innate follows three principles:')),
    ...N([
      T('**Hỏi thêm một câu ngoài dự tính, dễ trả lời nếu nói thật.** Ví dụ: ai gửi số tài khoản này, qua kênh nào? Phân tích tổng hợp về phỏng vấn cho thấy các kỹ thuật nhận thức, gồm câu hỏi ngoài dự tính, phân loại đúng 71% so với 56% ở cách hỏi thông thường [8]. Một nhóm khác phân tích lại và cho rằng lợi ích thật nhỏ hơn [9]. Đó cũng là phỏng vấn giữa người với người, nên hiệu quả qua chat cần được đo lại.', '**Add one unexpected question that is easy to answer truthfully.** For example: who sent you this account number, and how? A meta-analysis of interviews found that cognitive techniques, including unexpected questions, classified 71% correctly against 56% for standard questioning [8]. A re-analysis argues that the real gain is smaller [9]. These were also interviews by people, so the effect in chat must be measured again.'),
      T('**Thay đổi hành trình, không chỉ cảnh báo.** Thí nghiệm về gian lận thanh toán cho thấy thiết kế lại bước hành động hiệu quả hơn nhiều so với lời cảnh báo [10]. Vì vậy khi thấy đáng ngờ, Innate yêu cầu khách gác máy, chờ và nhận cuộc gọi từ số chính thức.', '**Change the journey, not only the warning.** A payment-fraud experiment found that redesigning the action step worked far better than warning text [10]. So when an answer is suspicious, Innate asks the customer to hang up, wait and take a call from the official number.'),
      T('**Không kết tội khách.** Trợ lý nói rõ mình là AI, dùng ngôn ngữ trung tính và luôn có nút gặp nhân viên. Câu trả lời của khách chỉ là tín hiệu; luật và nhân viên quyết định.', '**Never accuse the customer.** The assistant says it is an AI, stays neutral and always offers a person. Answers are only a signal; rules and staff decide.'),
    ], 'n1'),
    P(T('Người khó đọc chữ nhỏ có thể bấm nút loa để VNPT SmartVoice đọc câu hỏi. Innate không tự phát tiếng, vì kẻ lừa đảo có thể đang nghe máy.', 'People who find small text hard to read can tap a speaker button and VNPT SmartVoice reads the question. Innate never plays sound on its own, because the scammer may be listening on the phone.')),
    ...Img('ui', T('Bản thiết kế màn hình cho MVP: kiểm tra khuôn mặt, hội thoại, hồ sơ cho nhân viên. Dữ liệu minh họa.', 'MVP screen design: face check, dialogue, case file for staff. Illustrative data.'), T('Ba màn hình thiết kế', 'Three designed screens')),

    H1(T('3. Giá trị và tiềm năng ứng dụng', '3. Value and potential')),
    H2(T('Giá trị cho từng bên', 'Value for each side')),
    ...B([
      T('**Ngân hàng, ví:** đặt trước tỷ lệ khách bị hỏi như một ngân sách, thay vì chọn một ngưỡng điểm khó giải thích. Số lượt gọi eKYC và SmartBot nhờ đó cũng dự toán được.', '**Banks and wallets:** set the share of customers interrupted as a budget, instead of a score threshold that is hard to explain. The number of eKYC and SmartBot calls becomes predictable too.'),
      T('**Nhân viên:** nhận hồ sơ đã có nguyên nhân, bằng chứng và quy trình liên quan.', '**Staff:** receive a file that already has the cause, the evidence and the relevant procedure.'),
      T('**Khách hàng:** không thêm bước khi thao tác bình thường; có người hỗ trợ đúng lúc bị thúc ép.', '**Customers:** no extra step when all is normal; help at the moment they are under pressure.'),
    ]),
    H2(T('Quy mô thị trường', 'Market size')),
    P(T('Đơn vị tính là tài khoản được bảo vệ. Giá giả định là 2.000 đồng mỗi tài khoản mỗi năm, sẽ kiểm chứng khi phỏng vấn ngân hàng.', 'The unit is a protected account. The assumed price is 2,000 VND per account per year, to be tested in bank interviews.'), { keepNext: true }),
    ...Tb([13, 52, 35], [[T('Mức', 'Level'), T('Cơ sở', 'Basis'), T('Ước tính', 'Estimate')],
      ['**TAM**', T('267,4 triệu tài khoản cá nhân (9/2026) [11], 30,35 triệu ví hoạt động (9/2025) [12] và 10,89 triệu Mobile Money (9/2025) [13]. Một người có thể có nhiều tài khoản nên đây là mức trần', '267.4 million personal accounts (Sep 2026) [11], 30.35 million active wallets (Sep 2025) [12] and 10.89 million Mobile Money accounts (Sep 2025) [13]. One person can hold several, so this is a ceiling'), T('308,6 triệu tài khoản, khoảng 617 tỷ đồng/năm', '308.6 million accounts, about 617 billion VND/year')],
      ['**SAM**', T('Ví điện tử và Mobile Money, nơi PIN là thao tác chính', 'Wallets and Mobile Money, where the PIN is the main action'), T('41,2 triệu tài khoản, khoảng 82 tỷ đồng/năm', '41.2 million accounts, about 82 billion VND/year')],
      ['**SOM**', T('Mục tiêu 3 năm: 3 đơn vị, tổng 3 triệu tài khoản', 'Three-year goal: 3 institutions, 3 million accounts in total'), T('Khoảng 6 tỷ đồng/năm', 'About 6 billion VND/year')]]),
    H2(T('Tác động dự kiến', 'Expected impact')),
    P(T('Ví dụ một ví có 10 triệu giao dịch mỗi tháng. Giả định 20% thuộc nhóm cần kiểm tra (người nhận mới), trong đó một phần năm có giá trị lớn. Ngân sách là 5% cho giao dịch thường và 15% cho giao dịch lớn.', 'Take a wallet with 10 million transfers a month. Assume 20% fall in the group to be checked (new recipients), one fifth of them high-value. The budget is 5% for ordinary transfers and 15% for high-value ones.'), { keepNext: true }),
    ...Tb([46, 27, 27], [[T('Chỉ số', 'Metric'), T('Một ngưỡng chung', 'One fixed threshold'), T('Innate theo ngân sách', 'Innate with budgets')],
      [T('Giao dịch hợp lệ bị hỏi mỗi tháng', 'Genuine transfers interrupted per month'), T('900.000', '900,000'), T('**140.000** (giảm 84%)', '**140,000** (84% fewer)')],
      [T('Người lạ biết PIN bị chặn lại, giao dịch thường', 'PIN-knowing strangers stopped, ordinary transfers'), '96%', '48%'],
      [T('Người lạ biết PIN bị chặn lại, giao dịch lớn', 'PIN-knowing strangers stopped, high-value transfers'), '96%', '73%']]),
    P(T('Đây là đánh đổi có chủ đích: ít làm phiền hơn thì cũng bắt được ít hơn. Ngân hàng chọn điểm cân bằng theo giá trị rủi ro. Tỷ lệ lấy từ thử nghiệm ở Mục 5; cơ cấu giao dịch là giả định và sẽ thay bằng số thật của đơn vị thí điểm.', 'This is a deliberate trade-off: less friction also catches less. The bank picks the balance by value at risk. The rates come from the test in Section 5; the transaction mix is assumed and will be replaced by the pilot’s real data.')),

    H1(T('4. Đổi mới và lợi thế cạnh tranh', '4. Innovation and competitive position')),
    H2(T('Bức tranh cạnh tranh', 'Competitive landscape')),
    P(T('Sinh trắc học hành vi không phải ý tưởng mới, và chúng tôi không nhận là người đầu tiên. BioCatch phục vụ hơn 400 tổ chức tài chính, phân tích khoảng 20 tỷ phiên mỗi tháng [14]; Visa hoàn tất mua lại công ty này với giá 2,4 tỷ USD ngày 1/12/2026 [15]. Thương vụ cho thấy nhu cầu là thật. Phần Innate làm mới nằm ở bước sau khi có điểm rủi ro.', 'Behavioural biometrics is not new, and we do not claim to be first. BioCatch serves more than 400 financial institutions and analyses about 20 billion sessions a month [14]; Visa completed its 2.4 billion USD purchase of the company on 1 December 2026 [15]. The deal shows that the need is real. What Innate adds is what happens after the risk score.')),
    ...Tb([34, 11, 13, 12, 11, 9, 10], [[T('Tính năng cốt lõi', 'Core feature'), 'Innate', 'BioCatch', 'Feedzai', 'Threat Fabric', 'FIDES', T('Chỉ eKYC', 'eKYC only')],
      [T('1. Nhận diện chủ qua hành vi', '1. Owner recognition by behaviour'), YES, YES, YES, YES, '–', '–'],
      [T('2. Phát hiện bot, điều khiển từ xa', '2. Bot and remote-control detection'), YES, YES, YES, YES, PART, '–'],
      [T('3. Dấu hiệu khách bị dẫn dắt', '3. Signs of a coached customer'), PART, YES, YES, YES, YES, '–'],
      [T('4. Mạng lưới tài khoản nhận tiền lừa đảo', '4. Mule-account network'), '–', YES, PART, '–', PART, '–'],
      [T('5. Khuôn mặt sống ngay trong luồng', '5. Live face check in the flow'), YES, '–', PART, '–', YES, YES],
      [T('6. Trợ lý AI cho điều tra viên', '6. AI assistant for investigators'), YES, '–', YES, '–', '–', '–'],
      [T('**7. Nguyên nhân quyết định loại kiểm tra**', '**7. Cause decides the type of check**'), YES, '–', PART, '–', '–', '–'],
      [T('**8. Hội thoại tiếng Việt trước khi trừ tiền, có câu hỏi ngoài dự tính**', '**8. Vietnamese dialogue before the debit, with unexpected questions**'), YES, '–', PART, '–', PART, '–'],
      [T('**9. Ngân sách làm phiền theo nhóm giao dịch**', '**9. Friction budget per transaction group**'), YES, '–', '–', '–', '–', '–'],
      [T('**10. Đặc trưng cách gõ dấu tiếng Việt**', '**10. Vietnamese tone-typing style**'), PART, '–', '–', '–', '–', '–']], { center: true }),
    P(T('“Một phần”: có một phần hoặc đang thử nghiệm. “–”: chưa thấy trong tài liệu công khai chúng tôi tra được (12/2026), không có nghĩa là chắc chắn không có. Cột Innate là phạm vi thiết kế của MVP; Mục 6 cho biết phần nào đã chạy. Nguồn: [14], [16], [17], [18], [19].', '“Partly”: partial or experimental. “–”: not seen in the public material we found (December 2026), which does not prove absence. The Innate column is the MVP design scope; Section 6 shows what already runs. Sources: [14], [16], [17], [18], [19].'), { size: 19 }),
    P(T('**Bốn trên mười tính năng cốt lõi (7–10) khác biệt.** Không tính tính năng 10 vì còn là giả thuyết, tỷ lệ là 3/10, tức đạt mức 30% của tiêu chí. Đối thủ gần nhất ở tính năng 7 và 8 là Feedzai: họ có bước xác thực thêm, trì hoãn thanh toán và trợ lý phân tích ảnh chụp màn hình do khách gửi [16]. Innate khác ở chỗ chủ động hỏi trong chính giao dịch đang bị nghi ngờ.', '**Four of ten core features (7–10) are different.** Leaving out feature 10, which is still a hypothesis, the share is 3 in 10, which meets the 30% criterion. The closest competitor on features 7 and 8 is Feedzai, which offers step-up, payment delay and an assistant that analyses screenshots sent by customers [16]. Innate differs by asking, on its own initiative, inside the transfer under suspicion.')),
    P(T('**Dự án mã nguồn công khai gần nhất là FIDES [19]**, cũng dùng VNPT eKYC và SmartBot để ngăn lệnh chuyển tiền đáng ngờ. Theo tài liệu của họ, mọi trường hợp đáng ngờ đi qua cùng một bước kiểm tra bằng camera và giọng nói. Innate khác ở ba điểm: nhận ra chủ qua nhịp gõ PIN, chọn bước kiểm tra theo nguyên nhân, và giới hạn số khách bị hỏi bằng ngân sách.', '**The closest project with public source code is FIDES [19]**, which also uses VNPT eKYC and SmartBot to interrupt suspicious transfers. According to its documents, every suspicious case goes through the same camera and voice check. Innate differs in three ways: it recognises the owner by PIN rhythm, picks the check by cause, and limits how many customers are interrupted with a budget.')),
    H2(T('Học gì và bổ trợ thế nào', 'What we learn and how we fit together')),
    ...B([
      T('**Học từ BioCatch:** tách mô hình theo loại gian lận, dùng dấu hiệu do dự và cuộc gọi đang diễn ra [17]. Innate đưa các dấu hiệu này vào thử nghiệm, chưa nhận là đã làm được.', '**Learn from BioCatch:** separate models per fraud type, and signals such as hesitation and an active call [17]. Innate will test these signals and does not claim them yet.'),
      T('**Bổ trợ BioCatch:** Innate nhận điểm từ bên ngoài như một tín hiệu, rồi lo phần xác minh, hội thoại tiếng Việt và hồ sơ. Ngân hàng đã có BioCatch vẫn dùng được Innate. Theo Visa, VNPT Money là ví điện tử đầu tiên tại Việt Nam hỗ trợ Visa Pay [20], nên khả năng kết hợp này có cơ sở để trao đổi; hiện chưa có thỏa thuận nào.', '**Complement BioCatch:** Innate can take an outside score as one signal, then handle verification, the Vietnamese dialogue and the case file. A bank that already has BioCatch can still use Innate. According to Visa, VNPT Money is the first e-wallet in Vietnam to support Visa Pay [20], which gives a basis for that conversation; no agreement exists today.'),
      T('**Bổ trợ SIMO:** SIMO đánh giá tài khoản nhận tiền. Innate đánh giá người đang thao tác và cuộc trò chuyện với họ.', '**Complement SIMO:** SIMO assesses the receiving account. Innate assesses the person operating the app and the conversation with them.'),
    ]),
    H2(T('Mô hình kinh doanh và tiếp cận thị trường', 'Business model and go-to-market')),
    ...N([
      T('**Thí điểm chạy ngầm** tại một ví: chấm điểm nhưng không can thiệp. Ứng viên ưu tiên là VNPT Money, vì gần hệ sinh thái eKYC và có khách dùng Mobile Money.', '**Silent pilot** at one wallet: score without intervening. The preferred candidate is VNPT Money, which is close to the eKYC ecosystem and has Mobile Money customers.'),
      T('**Bật từng bước:** eKYC cho giao dịch lớn, sau đó đến hội thoại, và chỉ mở rộng khi đạt chỉ số ở Mục 5.', '**Switch on step by step:** eKYC for high-value transfers, then the dialogue, expanding only when the targets in Section 5 are met.'),
      T('**Bán kèm VNPT eKYC:** VNPT cho biết hơn 100 tổ chức tài chính đang dùng eKYC [21]. Innate là lý do để dùng thêm eKYC và SmartBot sau bước mở tài khoản. Thu phí theo tài khoản được bảo vệ cộng phí tích hợp.', '**Sell alongside VNPT eKYC:** VNPT reports more than 100 financial institutions using eKYC [21]. Innate gives them a reason to use eKYC and SmartBot after onboarding. Revenue is a fee per protected account plus integration.'),
    ], 'n2'),

    H1(T('5. Phương pháp AI', '5. AI method')),
    H2(T('Vì sao cần AI', 'Why AI')),
    P(T('Luật cố định như “trên 10 triệu thì hỏi khuôn mặt” không biết ai đang chạm vào màn hình. Nhịp gõ của mỗi người khác nhau và thay đổi dần, nên phải học từ dữ liệu. Ngược lại, quyết định giữ tiền cần giải thích được, nên Innate dùng luật tường minh ở bước cuối. AI tạo sinh chỉ trò chuyện, tóm tắt và tra cứu.', 'A fixed rule such as “above 10 million, ask for a face” cannot tell who is touching the screen. Typing rhythm differs between people and drifts over time, so it has to be learned from data. The decision to hold money, however, must be explainable, so Innate uses explicit rules at the last step. Generative AI only converses, summarises and looks things up.')),
    H2(T('Mỗi công nghệ làm một việc', 'Each technology has one job')),
    ...Tb([25, 40, 35], [[T('Công nghệ', 'Technology'), T('Cách hoạt động và lý do chọn', 'How it works and why'), T('Giới hạn và cách xử lý', 'Limit and mitigation')],
      [T('**Người hay máy** (LightGBM, tự xây)', '**Human or machine** (LightGBM, own)'), T('Học độ đều của nhịp và điểm chạm. Nhẹ, chạy nhanh, nêu được lý do', 'Learns timing regularity and touch position. Light, fast, gives reasons'), T('Bot biết mẫu của nạn nhân vẫn lọt nhiều. Thêm ngữ cảnh và eKYC', 'A bot that knows the victim’s template often passes. Add context and eKYC')],
      [T('**Chủ hay người khác** (LightGBM, tự xây)', '**Owner or other** (LightGBM, own)'), T('So khoảng cách với 3–5 lần nhập mẫu, bù thiếu dữ liệu bằng phương sai của số đông', 'Compares distance to 3–5 enrolment entries; population variance compensates for little data'), T('PIN ngắn nên tín hiệu yếu. Chỉ dùng để hỏi thêm', 'A PIN is short, so the signal is weak. Used only to ask for more')],
      [T('**Ngân sách làm phiền** (split conformal)', '**Friction budget** (split conformal)'), T('Đặt ngưỡng theo phân vị rủi ro của khách thật, riêng cho từng nhóm giao dịch [22]', 'Sets the threshold at a quantile of real customers’ risk, separately per transaction group [22]'), T('Cần dữ liệu đại diện. Hiệu chỉnh lại định kỳ', 'Needs representative data. Recalibrate regularly')],
      ['**VNPT eKYC**', T('Liveness face và Mask face chống giả mạo; Compare general so ảnh lúc đăng ký với ảnh hiện tại. Dùng khi nghi người khác, khi mở khóa và đặt lại PIN', 'Liveness face and Mask face against spoofing; Compare general matches the enrolment photo with the live one. Used when someone else is suspected, for unlocking and for PIN reset'), T('Không phát hiện chủ bị lừa. Khi đó dùng hội thoại', 'Cannot detect a deceived owner. Use the dialogue instead')],
      [T('**VNPT SmartBot nâng cao**', '**VNPT SmartBot, advanced**'), T('Hỏi khách theo kịch bản; tra cứu quy trình nội bộ cho nhân viên bằng tài liệu nạp vào', 'Asks the customer scripted questions; answers staff from uploaded internal procedures'), T('Có thể trả lời sai. Bắt buộc dẫn nguồn, không có quyền quyết định', 'Can be wrong. Must cite its source and has no authority to decide')],
      ['**VNPT SmartVoice**', T('Đọc câu hỏi của trợ lý thành tiếng cho người khó đọc chữ nhỏ', 'Reads the assistant’s questions aloud for people who find small text hard to read'), T('Kẻ lừa đảo có thể nghe được. Chỉ đọc khi khách bấm nút loa', 'The scammer may overhear. Plays only when the customer taps the speaker')],
      [T('**VNPT vnSocial** (mở rộng)', '**VNPT vnSocial** (extension)'), T('Theo dõi chủ đề nổi để cập nhật kịch bản lừa đảo', 'Follows trending topics to update scam scripts'), T('Nhân viên duyệt trước khi kịch bản được dùng', 'Staff approve a script before use')]]),
    P(T('Chúng tôi không dùng SmartReader, SmartVision, vnFace, SmartUX và GenAI Robot trong MVP vì chúng không giải quyết ba tình huống ở Mục 1.', 'We leave SmartReader, SmartVision, vnFace, SmartUX and GenAI Robot out of the MVP because they do not address the three situations in Section 1.')),
    H2(T('Kết quả thử nghiệm đã có', 'Results so far')),
    P(T('Dữ liệu là StrokePIN: 97 người thật nhập PIN 6 số trên điện thoại [23]. Mô hình được huấn luyện lại 5 lần, mỗi lần chấm trên những người chưa từng thấy. Ngưỡng ngân sách được hiệu chỉnh trên một nửa số người và kiểm tra trên nửa còn lại, lặp 300 lần. Bot do đội tự tạo.', 'The data is StrokePIN: 97 real people entering 6-digit PINs on a phone [23]. Models were retrained 5 times, each time scored on people never seen in training. Budget thresholds were calibrated on half of the people and tested on the other half, 300 times. The bots are our own.')),
    ...Img('chart', T('Chuyển tiền cho người nhận mới. Luật cũ hỏi 45% chủ thật; ngân sách 15% hỏi 15% và vẫn chặn lại 73% người lạ. Khoảng biến thiên 95% qua các lần chia: 10–20% và 70–77%.', 'Transfers to a new recipient. The old rule interrupts 45% of real owners; a 15% budget interrupts 15% and still stops 73% of strangers. 95% range across splits: 10–20% and 70–77%.'), T('Biểu đồ so sánh luật cũ và ngân sách làm phiền', 'Chart comparing the old rule with friction budgets')),
    ...B([
      T('**Tìm đúng nguyên nhân:** trong các phiên của người lạ bị luật hiện tại chặn lại, 92% được xếp đúng vào nhóm “người khác”.', '**Finding the right cause:** of the stranger sessions stopped by the current rule, 92% are correctly labelled “someone else”.'),
      T('**Bot:** bot đơn giản và phát lại lệch tối đa 10% bị chặn 100%. Phát lại lệch 15% chỉ bị chặn 43%, và bot biết mẫu của nạn nhân chỉ 18% (người nhận quen, luật hiện tại).', '**Bots:** simple bots and replay with up to 10% noise are stopped 100% of the time. Replay with 15% noise is stopped only 43% of the time, and a bot that knows the victim’s template only 18% (known recipient, current rule).'),
      T('**Kiểm tra khuôn mặt không cứu được phiên không bị nghi ngờ.** Vì vậy bước chấm điểm ban đầu vẫn là phần quan trọng nhất cần cải thiện.', '**The face check cannot save sessions that raise no suspicion.** The first scoring step is therefore still the most important one to improve.'),
      T('**Tốc độ:** chấm điểm trung vị 3,7 mili giây khi chạy nội bộ, chưa tính mạng.', '**Speed:** median scoring time 3.7 milliseconds locally, without network.'),
    ]),
    P(T('Giới hạn của phép thử: người lạ dùng máy khác với chủ nên kết quả có thể lạc quan; chưa có dữ liệu từ khách Việt Nam, bot thật hay nạn nhân bị dẫn dắt.', 'Limits of the test: strangers used a different phone from the owner, so results may be optimistic; there is no data yet from Vietnamese customers, real bots or coached victims.')),
    H2(T('Cơ sở học thuật và khoảng trống nghiên cứu', 'Academic basis and research gap')),
    ...B([
      T('**Hành vi chạm và gõ phân biệt được người:** nhập PIN trên điện thoại [24]; vị trí chạm giúp giảm sai số đáng kể [25]; khoảng cách chuẩn hóa đứng đầu trong 14 phương pháp trên bộ dữ liệu chuẩn [26].', '**Touch and typing distinguish people:** PIN entry on phones [24]; touch position cuts errors considerably [25]; scaled distance ranked first of 14 methods on a standard benchmark [26].'),
      T('**Đánh giá trung thực:** sai số thực tế có thể cao gấp gần ba lần khi bỏ các lỗi thí nghiệm thường gặp, 13,8% so với 4,9% [27]. Chúng tôi tách người huấn luyện và người kiểm tra.', '**Honest evaluation:** real error can be almost three times higher once common experimental mistakes are removed, 13.8% against 4.9% [27]. We keep training and test people separate.'),
      T('**Hành vi có thể bị bắt chước:** trong một thử nghiệm, tác nhân AI cấp hệ thống vượt qua bộ phát hiện ở trung bình 77,5% số thao tác [28]. Đây là lý do Innate không dựa vào một lớp duy nhất.', '**Behaviour can be imitated:** in one test, system-level AI agents evaded detectors on 77.5% of actions on average [28]. This is why Innate does not rely on one layer.'),
      T('**Hội thoại lừa đảo:** trong một nghiên cứu 2026, một mô hình ngôn ngữ dùng đơn lẻ bỏ sót 5,5% hội thoại lừa đảo, nhất là loại diễn biến chậm, và báo nhầm 6,7% hội thoại lành tính [29]. Innate vì thế ghép câu trả lời với bằng chứng của giao dịch.', '**Scam conversations:** in a 2026 study, a language model used alone missed 5.5% of scam conversations, mostly slow-building ones, and flagged 6.7% of harmless ones [29]. Innate therefore combines answers with transaction evidence.'),
    ]),
    P(T('**Khoảng trống:** chúng tôi không tìm thấy công trình bình duyệt nào đo việc nhận ra nạn nhân bị dẫn dắt qua thao tác chạm khi chuyển tiền, cũng như công trình về nhịp gõ Telex/VNI như một đặc trưng sinh trắc. Vòng 2 sẽ thu một bộ dữ liệu đóng vai có đồng thuận để bắt đầu trả lời câu hỏi này.', '**Gap:** we found no peer-reviewed work that measures detection of coached victims from touch behaviour during a transfer, nor work on Telex/VNI typing rhythm as a biometric. In Round 2 we will collect a consented role-play dataset to begin answering this.')),
    H2(T('Cách đánh giá và mục tiêu Vòng 2', 'Evaluation and Round 2 targets')),
    ...Tb([30, 40, 30], [[T('Câu hỏi', 'Question'), T('Cách đo', 'How we measure'), T('Mục tiêu', 'Target')],
      [T('Có giữ đúng ngân sách không?', 'Is the budget respected?'), T('Tối thiểu 30 người Việt, nhập mẫu và kiểm tra ở ngày khác nhau', 'At least 30 Vietnamese participants, enrolment and test on different days'), T('Tỷ lệ chủ bị hỏi lệch tối đa 5 điểm % so với ngân sách', 'Owner interruptions within 5 points of the budget')],
      [T('Có chặn được người lạ không?', 'Are strangers stopped?'), T('Đổi người trên cùng một điện thoại, biết PIN', 'Swap people on the same phone, PIN known'), T('Ít nhất 70% ở ngân sách 15%', 'At least 70% at a 15% budget')],
      [T('Hội thoại có giúp không?', 'Does the dialogue help?'), T('Đóng vai: một nửa bị dặn trước câu trả lời. So hội thoại với cảnh báo tĩnh, chia nhóm ngẫu nhiên', 'Role play: half are told what to answer. Dialogue against a static warning, randomised'), T('Tăng ít nhất 20 điểm % số người dừng lại; báo nhầm tối đa 10%', 'At least 20 points more people stop; at most 10% false alarms')],
      [T('Trợ lý có đáng tin không?', 'Is the assistant reliable?'), T('50 câu hỏi có đáp án từ quy trình mẫu, hai người chấm độc lập', '50 questions with answers from sample procedures, two independent graders'), T('Ít nhất 90% đúng và có dẫn nguồn', 'At least 90% correct with a source')],
      [T('Có đủ nhanh không?', 'Is it fast enough?'), T('Đo qua mạng, chưa tính bước khách trả lời', 'Measured over the network, excluding customer response time'), T('95% lượt chấm điểm dưới 300 mili giây', '95% of scores under 300 milliseconds')]]),

    H1(T('6. Kiến trúc và phạm vi MVP', '6. Architecture and MVP scope')),
    ...Img('arch', T('Kiến trúc và luồng dữ liệu. Innate khuyến nghị, hệ thống của ngân hàng quyết định.', 'Architecture and data flow. Innate recommends; the bank’s systems decide.'), T('Bốn khối: app, lõi Innate, VNPT AI, nhân viên', 'Four blocks: app, Innate core, VNPT AI, staff')),
    ...N([
      T('App gửi thời điểm và tọa độ chạm cùng ngữ cảnh giao dịch. Không gửi nội dung ghi chú; không lưu số PIN thật.', 'The app sends touch timing and position with the transaction context. It does not send the note text, and real PINs are not stored.'),
      T('Lõi Innate chấm điểm, so với ngân sách của nhóm giao dịch, rồi xác định nguyên nhân bằng luật tường minh.', 'The Innate core scores the session, compares it with the group’s budget, then finds the cause with explicit rules.'),
      T('Máy chủ gọi eKYC hoặc SmartBot nếu cần. Khóa API chỉ nằm ở máy chủ. Nếu dịch vụ lỗi, giao dịch lớn được tạm giữ cho nhân viên, giao dịch thường quay về cách xác thực sẵn có của ngân hàng.', 'The server calls eKYC or SmartBot when needed. API keys stay on the server. If a service fails, high-value transfers wait for staff and ordinary ones fall back to the bank’s existing authentication.'),
      T('Nhân viên xem hồ sơ và kết luận. Mọi bước được ghi nhật ký để kiểm toán.', 'Staff review the file and conclude. Every step is logged for audit.'),
    ], 'n3'),
    H2(T('Phạm vi MVP Vòng 2', 'Round 2 MVP scope')),
    ...Tb([36, 28, 36], [[T('Chức năng', 'Function'), T('Hiện trạng', 'Status'), T('Đầu ra ở Vòng 2', 'Round 2 output')],
      [T('API chấm điểm hành vi, trang thử trên điện thoại', 'Behaviour scoring API, phone test page'), T('Đã chạy', 'Running'), T('Hiệu chỉnh bằng dữ liệu của đội', 'Recalibrated on team data')],
      [T('Ngân sách làm phiền', 'Friction budget'), T('Đã thử nghiệm ngoại tuyến', 'Tested offline'), T('Đưa vào API, nhân viên rủi ro tự chỉnh', 'In the API, adjustable by risk staff')],
      [T('Bộ định tuyến nguyên nhân', 'Cause router'), T('Đã thử ngoại tuyến cho hai nguyên nhân', 'Tested offline for two causes'), T('Đủ ba nguyên nhân', 'All three causes')],
      ['VNPT eKYC', T('Chưa tích hợp', 'Not integrated'), T('Liveness, Mask và Compare general trong luồng chuyển tiền; dùng lại cho mở khóa và đặt lại PIN', 'Liveness, Mask and Compare general in the transfer flow; reused for unlocking and PIN reset')],
      [T('Hội thoại SmartBot', 'SmartBot dialogue'), T('Đã thiết kế', 'Designed'), T('Ba kịch bản: giả công an, đầu tư, người quen vay tiền', 'Three scripts: fake police, investment, friend asking for money')],
      [T('Hàng đợi hồ sơ và trợ lý nhân viên', 'Case queue and staff assistant'), T('Đã thiết kế', 'Designed'), T('Xem, hỏi, quyết định, gán nhãn', 'View, ask, decide, label')],
      ['SmartVoice', T('Chưa tích hợp', 'Not integrated'), T('Nút loa đọc câu hỏi của trợ lý', 'Speaker button that reads the assistant’s questions')],
      [T('vnSocial, gọi xác nhận tự động', 'vnSocial, automated confirmation calls'), T('Mở rộng', 'Extension'), T('Chỉ làm khi phần trên đã đạt', 'Only once the items above are done')]]),
    P(T('**Kịch bản trình diễn:** chủ tài khoản chuyển tiền không bị hỏi; một người khác biết PIN bị yêu cầu kiểm tra khuôn mặt và không qua; bot bị giữ lại; một người đóng vai nạn nhân nói câu đã được dặn, trợ lý hỏi thêm và nhân viên xử lý hồ sơ. Việc tích hợp với VNPT Money cần quyền truy cập từ VNPT; nếu chưa có, đội dùng ví mô phỏng và nói rõ điều đó.', '**Demo script:** the owner transfers without a question; another person who knows the PIN is asked for a face check and fails; a bot is held; someone playing a victim gives the coached answer, the assistant asks further and staff handle the case. Integration with VNPT Money needs access from VNPT; without it the team uses a simulated wallet and says so.')),

    H1(T('7. Khả thi và quản trị rủi ro', '7. Feasibility and risk management')),
    H2(T('Dữ liệu', 'Data')),
    ...Tb([26, 42, 32], [[T('Dữ liệu cần', 'Data needed'), T('Nguồn và quyền dùng', 'Source and rights'), T('Xử lý', 'Handling')],
      [T('Nhịp nhập PIN', 'PIN entry rhythm'), T('Hiện có StrokePIN, giấy phép phi thương mại CC BY-NC-SA 4.0. Vòng 2 thu của tình nguyện viên có đồng thuận', 'StrokePIN today, non-commercial CC BY-NC-SA 4.0 licence. Round 2 collects from consenting volunteers'), T('Dùng PIN thử, có quyền rút lại dữ liệu', 'Test PINs only, right to withdraw')],
      [T('Khuôn mặt', 'Face images'), T('Xử lý qua VNPT eKYC, chỉ của thành viên và tình nguyện viên', 'Processed through VNPT eKYC, team and volunteers only'), T('Lưu ảnh đăng ký ở phía ngân hàng; Innate chỉ giữ kết quả so khớp', 'Enrolment photos stay with the bank; Innate keeps only the match result')],
      [T('Kịch bản lừa đảo, quy trình', 'Scam scripts, procedures'), T('Cảnh báo công khai của công an và ngân hàng; quy trình mẫu do đội viết', 'Public police and bank warnings; sample procedures written by the team'), T('Ghi nguồn, có người duyệt', 'Sources recorded, human approval')],
      [T('Hội thoại bị dẫn dắt', 'Coached dialogues'), T('Đóng vai có đồng thuận', 'Consented role play'), T('Xóa thông tin cá nhân', 'Personal details removed')]]),
    H2(T('Rủi ro trọng yếu', 'Key risks')),
    ...Tb([32, 68], [[T('Rủi ro', 'Risk'), T('Biện pháp', 'Mitigation')],
      [T('Chủ thật bị nghi nhầm', 'A real owner is wrongly suspected'), T('Ngân sách làm phiền có trần; luôn có đường gặp nhân viên; theo dõi riêng nhóm lớn tuổi và người khó thao tác tay', 'Capped friction budget; a person is always reachable; older people and those with motor difficulties are monitored separately')],
      [T('Nạn nhân nói dối trợ lý', 'The victim lies to the assistant'), T('Ghép câu trả lời với người nhận, số tiền và hành vi; giao dịch lớn đáng ngờ vẫn phải chờ và gọi lại', 'Combine answers with recipient, amount and behaviour; suspicious high-value transfers still wait for a call back')],
      [T('Chèn lệnh hoặc trả lời bịa ở SmartBot', 'Prompt injection or invented answers in SmartBot'), T('SmartBot không có quyền cho chuyển hay giữ tiền; chỉ trả về lựa chọn định sẵn và dẫn nguồn', 'SmartBot cannot release or hold money; it returns fixed options and cites sources')],
      [T('Kẻ tấn công bắt chước hành vi', 'Attackers imitate behaviour'), T('Phát hiện phát lại, giới hạn cập nhật mẫu, eKYC cho giao dịch lớn', 'Replay detection, limited template updates, eKYC for high-value transfers')],
      [T('Chiếm tài khoản qua bước khôi phục', 'Account takeover through recovery'), T('Mở khóa và đặt lại PIN cần khuôn mặt sống khớp ảnh đăng ký; không khớp thì chuyển nhân viên', 'Unlocking and PIN reset need a live face that matches the enrolment photo; otherwise staff handle it')],
      [T('Quyền riêng tư', 'Privacy'), T('Xin đồng thuận, thu tối thiểu, mã hóa, có thời hạn xóa, theo Luật Bảo vệ dữ liệu cá nhân 2025', 'Consent, minimal collection, encryption and deletion deadlines under the 2025 Personal Data Protection Law')],
      [T('Tuân thủ Thông tư 53/2026', 'Compliance with Circular 53/2026'), T('Báo cho khách biết đang nói chuyện với AI, con người giám sát và rà soát [2]. Đội sẽ đối chiếu văn bản gốc với bộ phận pháp chế của đơn vị thí điểm', 'Tell customers they are talking to an AI, with human oversight and review [2]. The team will check the original text with the pilot’s legal staff')],
      [T('Bản quyền', 'Licensing'), T('Mô hình hiện tại chỉ dùng cho nghiên cứu và cuộc thi. Trước khi thương mại hóa phải huấn luyện lại bằng dữ liệu của đội hoặc xin phép tác giả', 'Current models are for research and the contest only. Before commercial use they must be retrained on our own data or licensed by the authors')]]),
    H2(T('Năng lực đội và phần đã có trước cuộc thi', 'Team capability and prior work')),
    P(T('Innate đạt Giải Nhì MoMo Tech Contest 2026. Phần có sẵn gồm API chấm điểm, hai mô hình hành vi, phát hiện phát lại, bộ giả lập bot và trang thử tại innate.odylytics.com. Phần làm mới cho cuộc thi này gồm định tuyến theo nguyên nhân, ngân sách làm phiền, tích hợp VNPT eKYC, SmartBot và SmartVoice, khôi phục tài khoản bằng khuôn mặt, hội thoại chống dẫn dắt, và hồ sơ cho nhân viên. Đội khai rõ để Ban tổ chức đánh giá đúng phần đóng góp mới. Đội có dùng công cụ AI để hỗ trợ nghiên cứu, lập trình và soạn tài liệu.', 'Innate won Second Prize at the MoMo Tech Contest 2026. Already built: the scoring API, two behaviour models, replay detection, a bot simulator and a test page at innate.odylytics.com. New for this contest: cause routing, the friction budget, VNPT eKYC, SmartBot and SmartVoice integration, account recovery by face, the anti-coaching dialogue and the staff case file. We state this so that the organisers can judge the new contribution fairly. The team uses AI tools to support research, coding and writing.')),

    H1(T('Tài liệu tham khảo', 'References')),
    P(T('Tin tức, văn bản pháp luật và tài liệu của hãng được tra cứu tháng 12/2026, phần lớn qua báo chí hoặc bản tóm tắt.', 'News, legal texts and vendor material were looked up in December 2026, mostly through press reports or summaries.'), { size: 19 }),
    ...Refs([
      T('Bộ Công an, vụ ngăn chặn lừa đảo 921 triệu đồng tại Hà Tĩnh, 11/2026.', 'Ministry of Public Security, 921 million VND scam prevented in Ha Tinh, Nov 2026.') + ' bocongan.gov.vn; doisongphapluat.com.vn',
      T('Thông tư 53/2026/TT-NHNN, theo Thời báo Ngân hàng và VietnamPlus.', 'Circular 53/2026/TT-NHNN, as reported by Banking Times and VietnamPlus.') + ' thoibaonganhang.vn; vietnamplus.vn',
      T('CafeF, thiệt hại do lừa đảo trực tuyến năm 2025, dẫn Bộ Công an.', 'CafeF, online scam losses in 2025, citing the Ministry of Public Security.') + ' cafef.vn',
      T('Báo Xây dựng, hơn 8,9 triệu lượt cảnh báo SIMO, 23/12/2026.', 'Construction Newspaper, more than 8.9 million SIMO warnings, 23 Dec 2026.') + ' baoxaydung.vn',
      T('Hiệp hội An ninh mạng quốc gia, khảo sát 12/2025, theo Báo Chính phủ.', 'National Cybersecurity Association, Dec 2025 survey, via the Government News.') + ' baochinhphu.vn',
      'Fratantonio et al. Cloak and Dagger: From Two Permissions to Complete Control of the UI Feedback Loop. IEEE S&P 2017. DOI 10.1109/SP.2017.39',
      T('Thông tư 50/2024/TT-NHNN, sửa đổi bởi Thông tư 77/2025/TT-NHNN; văn bản hợp nhất 25/VBHN-NHNN, 2026.', 'Circular 50/2024/TT-NHNN, amended by Circular 77/2025/TT-NHNN; consolidated text 25/VBHN-NHNN, 2026.') + ' luatvietnam.vn',
      'Vrij, Fisher, Blank. A cognitive approach to lie detection: a meta-analysis. Legal and Criminological Psychology 22(1), 2017. DOI 10.1111/lcrp.12088',
      'Levine, Blair, Carpenter. A critical look at meta-analytic evidence for the cognitive approach to lie detection. Legal and Criminological Psychology 23(1), 2018. DOI 10.1111/lcrp.12115',
      'Akesson, Gathergood, Quispe-Torreblanca. Preventing Payments Fraud in the FinTech Era: New Evidence from a Behavioural Experiment. CeDEx Discussion Paper 2023-08.',
      T('Số tài khoản thanh toán cá nhân cuối quý III/2026, theo VnBusiness và Soha, dẫn NHNN.', 'Personal payment accounts at the end of Q3 2026, via VnBusiness and Soha, citing the State Bank.') + ' vnbusiness.vn; soha.vn',
      T('Tạp chí Ngân hàng, ví điện tử đến cuối tháng 9/2025.', 'Banking Review, e-wallets to the end of September 2025.') + ' tapchinganhang.gov.vn',
      T('Số tài khoản Mobile Money, cuối tháng 9/2025, theo báo chí về Nghị định 368/2025/NĐ-CP.', 'Mobile Money accounts at the end of September 2025, press coverage of Decree 368/2025/ND-CP.') + ' congthuong.vn; vietnamfinance.vn',
      'IDTechWire; Finance Magnates. Visa completes acquisition of BioCatch, Dec 2026. idtechwire.com; financemagnates.com',
      'Visa. Visa Completes Acquisition of BioCatch, 1 Dec 2026. corporate.visa.com',
      'Feedzai. Scam prevention; ScamAlert, Mar 2025. feedzai.com; globenewswire.com',
      'BioCatch. Social Engineering Voice Scam Detection; Mule Account Detection. biocatch.com',
      'ThreatFabric. Fraud Risk Suite. threatfabric.com',
      T('FIDES, mã nguồn và tài liệu công khai, 6–7/2026.', 'FIDES, public source code and documents, Jun–Jul 2026.') + ' github.com/NguyenVuAnNhan/FIDES',
      T('Visa Việt Nam, ra mắt Visa Pay cùng VNPT Money, 12/2025.', 'Visa Vietnam, Visa Pay launch with VNPT Money, Dec 2025.') + ' visa.com.vn',
      'VNPT Global. Banking & Fintech. global.vnpt.vn',
      'Angelopoulos, Bates, Fisch, Lei, Schuster. Conformal Risk Control. ICLR 2024. arXiv:2208.02814',
      'Yao, Wang. StrokePIN: Enhancing PIN Authentication With Keystroke Dynamics for Mobile Devices. IEEE TDSC 2026. DOI 10.1109/TDSC.2026.3667918',
      'Zheng, Bai, Huang, Wang. You Are How You Touch: User Verification on Smartphones via Tapping Behaviors. ICNP 2014. DOI 10.1109/ICNP.2014.43',
      'Buschek, De Luca, Alt. Improving Accuracy, Applicability and Usability of Keystroke Biometrics on Mobile Touchscreen Devices. CHI 2015. DOI 10.1145/2702123.2702252',
      'Killourhy, Maxion. Comparing Anomaly-Detection Algorithms for Keystroke Dynamics. DSN 2009. DOI 10.1109/DSN.2009.5270346',
      'Georgiev et al. FETA: Fair Evaluation of Touch-based Authentication. arXiv:2201.10606 (2022)',
      'Wang et al. ActReal: System-Level Mobile Agents Challenge Mobile Automation Detection. arXiv:2608.30038 (preprint, 2026)',
      'Adnan, Manjunath, Khare. An Explainable Agentic System for Detection of Conversational Scams with Summary-Based Memory. arXiv:2607.11707 (preprint, 2026)',
    ]),
  ];
  const body = build({ Head, H1, H2, P, N, B, Tb, Img, Refs });
  const title = T('Innate: giao dịch viên AI cho kênh số', 'Innate: the AI teller for digital banking');
  fs.mkdirSync(TEX, { recursive: true });
  fs.writeFileSync(`${TEX}/proposal-${lang}.tex`, `% Generated by tools/vnpt/build_proposal.js. Edit the text there, the layout in innate.sty.\n\\documentclass[10pt]{article}\n\\usepackage{innate}\n\\hypersetup{pdftitle={${title}},pdfauthor={Odylytics},pdflang={${T('vi-VN', 'en-GB')}}}\n\\begin{document}\n\n${build(texBackend(lang, T)).join('\n')}\n\\end{document}\n`);
  const num = (reference, text, format = D.LevelFormat.DECIMAL, left = 400) => ({ reference, levels: [{ level: 0, format, text, alignment: D.AlignmentType.LEFT, style: { run: reference === 'ref' ? { size: 18 } : undefined, paragraph: { indent: { left, hanging: left - 60 } } } }] });
  const hs = (size, before, after, color) => ({ run: { font: FONT, size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true } });
  const doc = new D.Document({
    creator: 'Odylytics', title,
    styles: { default: { document: { run: { font: FONT, size: 22, color: INK, language: { value: lang === 'vi' ? 'vi-VN' : 'en-GB' } } }, title: hs(44, 0, 120, INK), heading1: hs(30, 360, 140, TEAL), heading2: hs(24, 220, 100, INK) }, paragraphStyles: [{ id: 'Foot', name: 'Foot', basedOn: 'Normal', run: { font: FONT, size: 17, color: '48605F' } }] },
    numbering: { config: [num('b', '•', D.LevelFormat.BULLET), num('n1', '%1.'), num('n2', '%1.'), num('n3', '%1.'), num('ref', '[%1]', D.LevelFormat.DECIMAL, 560)] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1134, right: 1134 } } },
      footers: { default: new D.Footer({ children: [new D.Paragraph({ style: 'Foot', alignment: D.AlignmentType.RIGHT, children: ['Odylytics · Innate · ', D.PageNumber.CURRENT, ' / ', D.PageNumber.TOTAL_PAGES].map(x => new D.TextRun({ size: 17, color: '48605F', children: [x] })) })] }) }, children: body }],
  });
  fs.mkdirSync(OUT, { recursive: true });
  D.Packer.toBuffer(doc).then(b => fs.writeFileSync(`${OUT}/Innate-VNPT-Proposal-${lang.toUpperCase()}.docx`, b));
}
