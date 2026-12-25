// ตัวตรวจชุด P1 (15 Dec 2026): ฟังก์ชันที่คู่แข่งมี · ค่าอ้างอิงคิดมือ เขียนไว้ในคอมเมนต์ทุกกรณี
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const C = require('./calc-core.js');
  const read = s => fs.readFileSync(fileFor(live, s), 'utf8');

  ok('หน้าแรก: ปุ่ม % ( ) +/− = AC ลบ (แป้นตาม DailyCraft) ประวัติ และคำแนะนำคีย์บอร์ด', () => {
    const h = read('');
    // 25 Dec 2026 (เครื่องคิดเลขให้เหมือนแอป): แป้นหน้าแรกเปลี่ยนเป็นของ DailyCraft ไม่มี Ans/M+ M− MR MC (id ปุ่มตามแอป)
    for (const k of ['percent', 'paren', 'sign', 'equals', 'clear', 'back']) assert.ok(h.includes('data-key="' + k + '"'), 'ปุ่ม ' + k);
    assert.ok(h.includes('data-history') && h.includes('data-history-clear'));
    assert.ok(h.includes('Enter = เท่ากับ') && h.includes('Esc = ล้าง'));
    const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
    // localStorage ทุกจุดต้องอยู่ใน store ที่ห่อ try/catch
    for (const m of app.matchAll(/localStorage\./g)) assert.ok(/try\{[^}]*$/.test(app.slice(Math.max(0, m.index - 60), m.index)), 'localStorage นอก try ที่ตำแหน่ง ' + m.index);
    assert.ok(/get\(k,d\)\{try\{const v=localStorage\.getItem/.test(app) && /set\(k,v\)\{try\{localStorage\.setItem/.test(app));
  });

  ok('หน้าแรก: ± สลับเครื่องหมายตัวเลขตัวท้าย และ Ans แทนคำตอบก่อนหน้า', () => {
    assert.strictEqual(C.toggleSign('12+5'), '12+(-5)');
    assert.strictEqual(C.toggleSign('12+(-5)'), '12+5');
    assert.strictEqual(C.toggleSign('3.5'), '(-3.5)');
    assert.strictEqual(C.toggleSign('2*Ans'), '2*(-Ans)');
    assert.strictEqual(C.toggleSign(''), '-');
    assert.strictEqual(C.expandAns('Ans*2', 36), '(36)*2');
    assert.strictEqual(C.expandAns('Ans*2', 36n), '(36)*2'); // ตัวประมวลผลคืนจำนวนเต็มเป็น BigInt
    assert.strictEqual(C.expandAns('Ans', 1e-7), '(0.0000001)');
    assert.strictEqual(C.expandAns('5+5', null), '5+5');
    assert.throws(() => C.expandAns('Ans+1', null), /ยังไม่มีคำตอบก่อนหน้า/);
    // คิดมือ: 36 × 2 = 72 · 12 + (−5) = 7 · 200 + 10% = 220 · 50% = 0.5
    assert.strictEqual(Number(C.evaluateWithSteps(C.expandAns('Ans*2', 36n)).value), 72);
    assert.strictEqual(Number(C.evaluateWithSteps(C.toggleSign('12+5')).value), 7);
    assert.strictEqual(Number(C.evaluateWithSteps('200+10%').value), 220);
    assert.strictEqual(Number(C.evaluateWithSteps('50%').value), 0.5);
  });

  ok('ถอด VAT: หัก ณ ที่จ่าย ค่าอ้างอิงคิดมือ (ฐานภาษี = ยอดก่อน VAT)', () => {
    const W = (a, m, r) => { const x = C.withholding(a, m, r); return [x.base, x.vat, x.gross, x.wht, x.transfer]; };
    // 10,000 ยังไม่รวม VAT หัก 3%: VAT 700, หัก 300, โอน 10,700 − 300 = 10,400
    assert.deepStrictEqual(W(10000, 'excl', 3), [10000, 700, 10700, 300, 10400]);
    // 10,700 รวม VAT แล้ว: ÷1.07 = 10,000 ได้ผลเดียวกัน
    assert.deepStrictEqual(W(10700, 'incl', 3), [10000, 700, 10700, 300, 10400]);
    // e-WHT 1%: หัก 100 โอน 10,600
    assert.deepStrictEqual(W(10000, 'excl', 1), [10000, 700, 10700, 100, 10600]);
    // ค่าเช่า 50,000 ไม่มี VAT หัก 5% = 2,500 โอน 47,500
    assert.deepStrictEqual(W(50000, 'none', 5), [50000, 0, 50000, 2500, 47500]);
    // ค่าโฆษณา 20,000 + VAT 1,400 หัก 2% = 400 โอน 21,000
    assert.deepStrictEqual(W(20000, 'excl', 2), [20000, 1400, 21400, 400, 21000]);
    // ปัดครึ่งขึ้น: 1,234.50 × 7% = 86.415 → 86.42 · × 3% = 37.035 → 37.04 · 1,320.92 − 37.04 = 1,283.88
    assert.deepStrictEqual(W(1234.5, 'excl', 3), [1234.5, 86.42, 1320.92, 37.04, 1283.88]);
    assert.strictEqual(C.withholding(999, 'excl', 3).below1000, true);
    assert.strictEqual(C.withholding(1000, 'excl', 3).below1000, false);
    assert.throws(() => C.withholding(NaN, 'excl', 3), /ตัวเลข/);
    assert.throws(() => C.withholding(-5, 'excl', 3), /มากกว่า 0/);
    assert.throws(() => C.withholding(100, 'x', 3), /VAT/);
  });

  ok('ถอด VAT: ฟอร์มหัก ณ ที่จ่ายครบ (บทบาท อัตรา e-WHT ปุ่มคัดลอก) และ FAQ อ้างกรมสรรพากร', () => {
    const h = read('ถอด-vat');
    for (const s of ['data-wht-form', 'value="payer"', 'value="payee"', 'data-wht-copy', 'value="e1"', 'value="5"', 'value="2"', 'value="1"', 'value="3"',
      'https://www.rd.go.th/fileadmin/download/insight_pasi/wht_3_53_030260.pdf', 'https://www.rd.go.th/fileadmin/user_upload/kormor/newlaw/tp371A.pdf',
      'หัก ณ ที่จ่าย 3% คิดจากยอดก่อน VAT', 'e-Withholding Tax หักกี่เปอร์เซ็นต์', 'ท.ป.371/2569'])
      assert.ok(h.includes(s), 'ไม่พบ ' + s);
    // FAQ ต้องอยู่ใน JSON-LD ด้วย
    const ld = (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []).join('');
    assert.ok(ld.includes('e-Withholding Tax หักกี่เปอร์เซ็นต์'));
  });

  ok('คำนวณอายุ: พ.ศ./ค.ศ. นับวันระหว่าง 2 วันที่ (ทุกวัน/5 วัน/6 วัน) และบวกลบวัน ค่าอ้างอิงคิดมือ', () => {
    assert.strictEqual(C.eraToCE(2569, 'be'), 2026);
    assert.strictEqual(C.eraToCE(2026, 'ce'), 2026);
    assert.throws(() => C.eraToCE(2569, 'ce'), /ดูเหมือนเป็น พ.ศ./);
    assert.throws(() => C.eraToCE(1990, 'be'), /ดูเหมือนเป็น ค.ศ./);
    assert.throws(() => C.eraToCE(0, 'be'), /ยังไม่ได้กรอกปี/);
    // ม.ค. 2026 เริ่มวันพฤหัส 31 วัน: 4 สัปดาห์เต็ม (20 วันจ-ศ, 24 วันจ-ส) + พฤ ศ ส → 22 และ 27
    let r = C.dateDiff(2026, 1, 1, 2026, 1, 31);
    assert.deepStrictEqual([r.days, r.inclusive, r.work5, r.work6], [30, 31, 22, 27]);
    // ธ.ค. 2026 เริ่มวันอังคาร: 20 + อ พ พฤ = 23 · 24 + 3 = 27 · กลับวันได้ผลเดียวกัน
    r = C.dateDiff(2026, 12, 31, 2026, 12, 1);
    assert.deepStrictEqual([r.days, r.swapped, r.work5, r.work6], [30, true, 23, 27]);
    // วันเดียว (วันเสาร์ 31 ม.ค. 2026): ทุกวัน 1, ทำงาน 5 วัน 0, ทำงาน 6 วัน 1
    r = C.dateDiff(2026, 1, 31, 2026, 1, 31);
    assert.deepStrictEqual([r.days, r.inclusive, r.work5, r.work6], [0, 1, 0, 1]);
    // 28 ก.พ. 2024 + 2 = 1 มี.ค. 2024 (ปีอธิกสุรทิน) วันศุกร์
    assert.strictEqual(C.thaiDate(C.addDays(2024, 2, 28, 2), 'be'), 'วันศุกร์ 1 มีนาคม พ.ศ. 2567 (ค.ศ. 2024)');
    // 15 ธ.ค. 2026 + 100 วัน: เหลือ ธ.ค. 16 → 84, ม.ค. 31 → 53, ก.พ. 28 → 25 = 25 มี.ค. 2027 · 100 = 14 สัปดาห์ + 2 วันจากวันอังคาร = พฤหัส
    assert.strictEqual(C.thaiDate(C.addDays(2026, 12, 15, 100), 'ce'), 'วันพฤหัสบดี 25 มีนาคม ค.ศ. 2027 (พ.ศ. 2570)');
    assert.strictEqual(C.thaiDate(C.addDays(2026, 3, 1, -1), 'be'), 'วันเสาร์ 28 กุมภาพันธ์ พ.ศ. 2569 (ค.ศ. 2026)');
    // อายุ 15 ก.พ. 1997 ถึง 15 ธ.ค. 2026: 29 ปี 10 เดือน 0 วัน รวม 29×365 + 7 วันอธิกสุรทิน + 303 = 10,895 วัน
    const a = C.ageBetween(1997, 2, 15, 2026, 12, 15);
    assert.deepStrictEqual([a.years, a.months, a.days, a.totalDays], [29, 10, 0, 10895]);
    const h = read('คำนวณอายุ');
    for (const s of ['data-age-era', 'data-dd-form', 'data-dd-era', 'data-dda-y', 'data-ddb-y', 'data-dd-add', 'data-dd-sub', 'ยังไม่หักวันหยุดนักขัตฤกษ์'])
      assert.ok(h.includes(s), 'ไม่พบ ' + s);
  });

  ok('คำนวณเกรด: GPAX สะสม และเกรดเทอมนี้ที่ต้องได้เพื่อถึงเป้า ค่าอ้างอิงคิดมือ', () => {
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b);
    // เดิม 3.25 × 60 = 195 · เทอมนี้ 26 คะแนน 8 หน่วยกิต → 221 ÷ 68 = 3.25
    let c = C.gpaxCombine(3.25, 60, 26, 8); near(c.points, 221); near(c.credits, 68); near(c.gpax, 3.25);
    // เดิม 3.25 × 60 = 195 + 63 = 258 ÷ 78 = 3.307692…
    c = C.gpaxCombine(3.25, 60, 63, 18); near(c.gpax, 258 / 78);
    // 2.80 × 60 = 168 · เป้า 3.00 × 81 = 243 · ต้องได้ 75 ÷ 21 = 3.5714 · ได้ 4.00 ทุกวิชา = (168 + 84) ÷ 81 = 3.1111
    let r = C.requiredGpa(2.8, 60, 21, 3); near(r.required, 75 / 21); near(r.max, 252 / 81); assert.ok(r.possible && !r.already);
    // เป้า 3.5 ต้องได้ (283.5 − 168) ÷ 21 = 5.5 > 4 → เป็นไปไม่ได้
    r = C.requiredGpa(2.8, 60, 21, 3.5); near(r.required, 5.5); assert.strictEqual(r.possible, false);
    // เป้า 2.00: ต้องได้ (162 − 168) ÷ 21 < 0 → ถึงเป้าแล้ว GPAX ต่ำสุด 168 ÷ 81
    r = C.requiredGpa(2.8, 60, 21, 2); assert.strictEqual(r.already, true); near(r.min, 168 / 81);
    // ยังไม่มีหน่วยกิตเดิม: เป้า 3.00 ต้องได้ 3.00 พอดี
    near(C.requiredGpa(0, 0, 18, 3).required, 3);
    assert.throws(() => C.requiredGpa(2.8, 60, 0, 3), /มากกว่า 0/);
    assert.throws(() => C.requiredGpa(4.2, 60, 21, 3), /ระหว่าง 0 ถึง 4/);
    assert.throws(() => C.gpaxCombine(3, -1, 10, 3), /ติดลบ/);
    const h = read('คำนวณเกรด');
    for (const s of ['data-prev-gpax', 'data-prev-credits', 'data-target-form', 'data-t-gpax', 'data-t-credits', 'data-t-term', 'data-t-target'])
      assert.ok(h.includes(s), 'ไม่พบ ' + s);
  });

  ok('TDEE: แคลอรีตามเป้าหมาย และตารางทุกระดับกิจกรรม ค่าอ้างอิงคิดมือ', () => {
    const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, a + ' != ' + b);
    // ชาย 70 กก. 175 ซม. 30 ปี: BMR = 700 + 1,093.75 − 150 + 5 = 1,648.75 · × 1.55 = 2,555.5625
    const r = C.tdee('male', 70, 175, 30, 1.55); near(r.bmr, 1648.75); near(r.tdee, 2555.5625);
    const g = C.tdeeGoals(r.tdee, r.bmr);
    assert.deepStrictEqual(g.map(x => x.delta), [-500, -250, 0, 250, 500]);
    near(g[0].kcal, 2055.5625); near(g[4].kcal, 3055.5625);
    // 500 × 7 ÷ 7,700 = 0.4545 กก./สัปดาห์
    near(g[0].kgPerWeek, -500 * 7 / 7700); near(g[3].kgPerWeek, 250 * 7 / 7700);
    assert.ok(g.every(x => !x.belowBmr));
    // หญิง 45 กก. 155 ซม. 25 ปี นั่งทำงาน: BMR = 450 + 968.75 − 125 − 161 = 1,132.75 · TDEE 1,359.3 · −500 = 859.3 < BMR
    const f = C.tdee('female', 45, 155, 25, 1.2); near(f.bmr, 1132.75);
    const fg = C.tdeeGoals(f.tdee, f.bmr); assert.strictEqual(fg[0].belowBmr, true); assert.strictEqual(fg[2].belowBmr, false);
    // ตารางในหน้าใช้ตัวคูณจากตัวเลือก: ต้องมีครบ 5 ระดับ
    const h = read('คำนวณ-tdee');
    for (const v of ['1.2', '1.375', '1.55', '1.725', '1.9']) assert.ok(h.includes('<option value="' + v + '"'), 'ไม่มีตัวคูณ ' + v);
    const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
    assert.ok(app.includes('tdeeExtra(r,f)') && app.includes("$$('[data-tdee-act] option')"));
  });

  ok('BTU: ประเภทห้องตาม Carrier ห้องใต้หลังคา แดด เพดานสูง และ FAQ อ้าง Carrier ค่าอ้างอิงคิดมือ', () => {
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);
    // ตัวอย่างในบทความ Carrier: 3.5 × 3.7 × 800 = 10,360 → แอร์ 12,000
    let r = C.btuCarrier(3.5, 3.7, 800, false, false); near(r.btu, 10360); assert.strictEqual(r.size, 12000);
    // 4 × 5 × 850 × 1.15 × 1.2 = 23,460 → 24,000
    r = C.btuCarrier(4, 5, 850, true, true); near(r.btu, 23460); assert.strictEqual(r.size, 24000);
    // สำนักงาน 6 × 6 × 1,000 = 36,000 พอดี → 36,000 · × 1.2 = 43,200 เกินขนาดที่ขาย
    assert.strictEqual(C.btuCarrier(6, 6, 1000, false, false).size, 36000);
    assert.strictEqual(C.btuCarrier(6, 6, 1000, false, true).size, null);
    // ฐาน 2.70 ม. ตาม Daikin: เพดาน 3.6 ม. = 20 × 750 × 3.6 ÷ 2.7 = 20,000 · 2.7 และ 2.5 ม. ไม่คูณ = 15,000 · 4.05 ม. × 900 = 20 × 900 × 1.5 = 27,000
    near(C.btu(4, 5, false, 3.6).btu, 20000); near(C.btu(4, 5, false, 2.7).btu, 15000); near(C.btu(4, 5, false, 2.5).btu, 15000); near(C.btu(4, 5, false).btu, 15000);
    near(C.btuCarrier(4, 5, 900, false, false, 4.05).btu, 27000);
    assert.ok(read('คำนวณ-btu-แอร์').includes('https://www.daikin.co.th/service-btu-calculation'));
    assert.throws(() => C.btu(4, 5, false, 'abc'), /ความสูงเพดาน/);
    assert.throws(() => C.btuCarrier(4, 5, 700, false, false), /ประเภทห้อง/);
    const h = read('คำนวณ-btu-แอร์');
    for (const s of ['data-btu-mode', 'data-btu-room', 'data-btu-attic', 'data-btu-csun', 'data-btu-h', 'https://carrierthailand.com/btu-calculator/',
      'Carrier ประเทศไทยใช้ 800 สำหรับห้องนอน', 'Toshiba ประเทศไทยใช้ 700', 'Midea ประเทศไทยแนะนำ'])
      assert.ok(h.includes(s), 'ไม่พบ ' + s);
    // FAQ Carrier ต้องอยู่ใน JSON-LD ด้วย
    const ld = (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []).join('');
    assert.ok(ld.includes('Carrier ประเทศไทยใช้ 800'));
  });

  ok('มวลโมเลกุล: น้ำผลึก วงเล็บเหลี่ยม ค่าปัดแบบห้องเรียน และแปลงกรัม/โมล/อนุภาค/ลิตร STP ค่าอ้างอิงคิดมือ', () => {
    const S = require('./sci-tools.js');
    const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' != ' + b);
    // น้ำผลึก 3 แบบให้ค่าเดียวกัน · IUPAC: 63.546 + 32.06 + 9 × 15.999 + 10 × 1.008 = 249.677
    for (const f of ['CuSO4·5H2O', 'CuSO4*5H2O', 'CuSO4.5H2O']) near(S.molarMass(f), 249.677);
    // K3[Fe(CN)6] = 3 × 39.098 + 55.845 + 6 × (12.011 + 14.007) = 329.247
    near(S.molarMass('K3[Fe(CN)6]'), 329.247);
    // ค่าปัด: CuSO4·5H2O = 63.5 + 32 + 64 + 90 = 249.5 · NaCl = 23 + 35.5 = 58.5 · H2SO4 = 2 + 32 + 64 = 98 · CaCO3 = 40 + 12 + 48 = 100
    near(S.molarMassWith('CuSO4·5H2O', 'textbook'), 249.5); near(S.molarMassWith('NaCl', 'textbook'), 58.5);
    near(S.molarMassWith('H2SO4', 'textbook'), 98); near(S.molarMassWith('CaCO3', 'textbook'), 100);
    assert.strictEqual(S.molarMassWith('Xx2', 'textbook'), null);
    // H2SO4 49 g ÷ 98 = 0.5 mol → 0.5 × 6.02e23 = 3.01e23 โมเลกุล → 0.5 × 22.4 = 11.2 L
    let r = S.moleConvert(98, 49, 'g', 'textbook');
    near(r.mol, 0.5); near(r.particles, 3.01e23, 1e9); near(r.litres, 11.2);
    // CO2 (44.01) 11.2 L ที่ STP = 0.5 mol = 22.005 g
    r = S.moleConvert(44.01, 11.2, 'L', 'iupac'); near(r.mol, 0.5); near(r.grams, 22.005);
    // 1.204428152e24 อนุภาค ÷ 6.02214076e23 = 2 mol
    near(S.moleConvert(18.015, 1.204428152e24, 'particles', 'iupac').mol, 2);
    near(S.moleConvert(18, 3, 'mol', 'textbook').grams, 54);
    assert.ok(S.moleConvert(98, -1, 'g').errTh && S.moleConvert(98, NaN, 'g').errTh && S.moleConvert(0, 1, 'g').errTh && S.moleConvert(98, 1, 'kg').errTh);
    const ui = fs.readFileSync(path.join(__dirname, 'sci-ui.js'), 'utf8');
    for (const s of ['value="textbook"', 'mole-form', 'value="particles"', 'value="L"', 'CuSO4·5H2O']) assert.ok(ui.includes(s), 'ไม่พบ ' + s);
    assert.ok(read('คำนวณมวลโมเลกุล').includes('sci-ui.js'));
  });

  ok('A-Level ทปอ.: มวลอะตอมตามตารางหน้า 4 ครบ 118 ธาตุ NA 6.02e23 และ TDEE ต่ำกว่า BMR ไม่แสดงตัวเลข', () => {
    const S = require('./sci-tools.js');
    const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, a + ' != ' + b);
    assert.strictEqual(Object.keys(S.ALEVEL_WEIGHTS).length, 118);
    for (const s of Object.keys(S.ATOMIC_WEIGHTS)) assert.ok(s in S.ALEVEL_WEIGHTS, s);
    const A = S.ALEVEL_WEIGHTS;
    for (const [k, v] of [['H', 1.0], ['O', 16.0], ['S', 32.1], ['Cl', 35.5], ['Cu', 63.5], ['Tc', 98], ['Mo', 96.0], ['I', 126.9], ['Te', 127.6], ['Og', 294], ['Lr', 262]]) assert.strictEqual(A[k], v, k);
    // H2SO4 = 2 × 1.0 + 32.1 + 4 × 16.0 = 98.1 · CuSO4·5H2O = 63.5 + 32.1 + 9 × 16.0 + 10 × 1.0 = 249.6 · NaCl = 23.0 + 35.5 = 58.5
    near(S.molarMassWith('H2SO4', 'alevel'), 98.1); near(S.molarMassWith('CuSO4·5H2O', 'alevel'), 249.6); near(S.molarMassWith('NaCl', 'alevel'), 58.5);
    // 98.1 g H2SO4 = 1 mol = 6.02e23 โมเลกุล
    const r = S.moleConvert(98.1, 98.1, 'g', 'alevel'); near(r.mol, 1); assert.strictEqual(r.NA, 6.02e23);
    const ui = fs.readFileSync(path.join(__dirname, 'sci-ui.js'), 'utf8');
    assert.ok(ui.includes('value="alevel"') && ui.includes('https://assets.mytcas.com/69/answer/tcas69-chem-a-level.pdf'));
    // TDEE หญิง 55 ปี 45 กก. 150 ซม. 1.2: BMR = 450 + 937.5 − 275 − 161 = 951.5 · TDEE = 1,141.8 · −500 = 641.8 และ −250 = 891.8 ต่ำกว่า BMR
    const C = require('./calc-core.js'), t = C.tdee('female', 45, 150, 55, 1.2); near(t.bmr, 951.5, 1e-6);
    const g = C.tdeeGoals(t.tdee, t.bmr); assert.deepStrictEqual(g.map(x => x.belowBmr), [true, true, false, false, false]);
    const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
    assert.ok(/x\.belowBmr\?'<td colspan="2"[^']*>ต่ำกว่า BMR ไม่แนะนำโดยไม่มีแพทย์หรือนักโภชนาการดูแล</.test(app));
  });
};
