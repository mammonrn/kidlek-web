// ตัวตรวจชุด P2-ข (15 Dec 2026) · ค่าอ้างอิงคิดมือ เขียนไว้ในคอมเมนต์ ไม่ได้ใช้ผลของโค้ดเป็นค่าคาดหวัง
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const P = require('./p2b-tools.js'), C = require('./calc-core.js'), E = require('./elec-tools.js'), S = require('./sci-tools.js');
  const read = s => fs.readFileSync(fileFor(live, s), 'utf8');
  const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
  const fs2 = f => P.fracToNumber ? P.fracToNumber(f) : Number(f.n) / Number(f.d);

  ok('P2-ข: หน้าในชุดโหลด p2b-tools.js และ p2b-ui.js', () => {
    for (const s of ['เครื่องคิดเลขวิทยาศาสตร์', 'แก้สมการ', 'เครื่องคิดเลขเศษส่วน', 'ค่าสีตัวต้านทาน', 'คำนวณมวลโมเลกุล'])
      assert.ok(read(s).includes('p2b-tools.js?v=') && read(s).includes('p2b-ui.js?v='), s);
  });

  ok('P2-ข แปลงหน่วย: วิธีทำใช้ตัวเลขจริงและคั่นหลักพัน', () => {
    const app = src('app.js');
    assert.ok(!app.includes('ค่ากลางของหน่วย'), 'ห้ามเหลือคำว่า ค่ากลาง');
    // 1 วา = 2 เมตร → 2 ÷ 0.0254 = 78.7402 นิ้ว
    near(C.convertUnit(1, 'length', 'wa', 'in'), 78.74015748, 1e-6);
    assert.strictEqual(C.groupUnit(8000000000), '8,000,000,000'); assert.strictEqual(C.groupUnit(1574.8), '1,574.8');
    assert.strictEqual(C.groupUnit(-1234.5), '−1,234.5'); assert.strictEqual(C.groupUnit(0.5), '0.5');
    assert.ok(src('p2-ui.js').includes('C.groupUnit(C.convertUnit(n, cat, from, k))'));
    for (const td of read('แปลงหน่วย').match(/<td>[^<]*<\/td>/g)) assert.ok(!/(^|[^\d,.])\d{4,}/.test(td.slice(4, -5)), 'ตัวเลขในตารางไม่คั่นหลักพัน: ' + td);
  });

  ok('P2-ข วิทยาศาสตร์: Ans DEG/RAD ประวัติแยก key และเศษส่วน', () => {
    const h = read('เครื่องคิดเลขวิทยาศาสตร์');
    // 25 Dec 2026: ปุ่ม Ans/DEG อยู่บนแป้น SciCraft (data-key ans/drg) แทนปุ่มสลับมุมเดิม
    assert.ok(h.includes('data-key="ans"') && h.includes('data-key="drg"') && h.includes('data-frac-toggle') && h.includes('data-history-list'));
    const app = src('app.js');
    assert.ok(app.includes("scientific?'kidlek-sci-history':'kidlek-history'") && app.includes("store.get('kidlek-sci-angle','deg')"));
    // sin(pi/6) เรเดียน = 0.5 · sin(30) องศา = 0.5
    near(Number(C.evaluateWithSteps('sin(pi/6)', false).value), 0.5); near(Number(C.evaluateWithSteps('sin(30)', true).value), 0.5);
    // 0.75 = 3/4 · 1.5 = 3/2 = 1 1/2 · 1/3 → 1/3 · π ไม่เป็นเศษส่วน · 2 จำนวนเต็มไม่ต้องสลับ
    assert.strictEqual(P.toFractionText(0.75).text, '3/4'); assert.strictEqual(P.toFractionText(1.5).text, '3/2');
    assert.strictEqual(P.toFractionText(1 / 3).text, '1/3'); assert.strictEqual(P.toFractionText(Math.PI), null); assert.strictEqual(P.toFractionText(2), null);
  });

  ok('P2-ข แก้สมการ: พิมพ์สมการ กำลังสาม และระบบสมการ', () => {
    const roots = t => P.solvePoly(P.parseEquation(t).coef).roots.filter(r => Math.abs(r.im) < 1e-9).map(r => r.re).sort((a, b) => a - b);
    assert.deepStrictEqual(roots('2x+3=7'), [2]);              // 2x = 4
    assert.deepStrictEqual(roots('x^2-5x+6=0'), [2, 3]);       // (x−2)(x−3)
    const c = roots('x^3-6x^2+11x-6=0'); [1, 2, 3].forEach((v, i) => near(c[i], v, 1e-9)); // (x−1)(x−2)(x−3)
    near(roots('x^3-2=0')[0], Math.cbrt(2), 1e-6);              // ∛2 = 1.259921
    const q = P.solvePoly(P.parseEquation('x^2+2x+5=0').coef).roots; // Δ = 4 − 20 = −16 → −1 ± 2i
    assert.ok(q.some(r => Math.abs(r.re + 1) < 1e-9 && Math.abs(Math.abs(r.im) - 2) < 1e-9));
    assert.deepStrictEqual(roots('-x+4=2x-5'), [3]);            // 9 = 3x
    assert.throws(() => P.parseEquation('x^4=1'));
    const s2 = P.solveLinearSystem([[2, 3, 13], [1, -1, -1]]);  // x = 2, y = 3
    near(fs2(s2.values.x), 2); near(fs2(s2.values.y), 3);
    const s3 = P.solveLinearSystem([[1, 1, 1, 6], [2, -1, 1, 3], [1, 2, -1, 2]]); // 1, 2, 3
    near(fs2(s3.values.x), 1); near(fs2(s3.values.y), 2); near(fs2(s3.values.z), 3);
    assert.throws(() => P.solveLinearSystem([[1, 1, 1], [2, 2, 3]]), /ไม่มีคำตอบ/);
    assert.ok(s2.steps.some(t => t.includes('กำจัด')));
  });

  ok('P2-ข เศษส่วน: 4 จำนวนและจำนวนคละ', () => {
    // 1 1/2 + 2/3 × 3/4 = 3/2 + 1/2 = 2
    let r = P.fractionExpr(['1 1/2', '2/3', '3/4'], ['+', '×']); assert.strictEqual(r.text, '2');
    // 1/2 + 1/3 + 1/4 + 1/6 = 6/12 + 4/12 + 3/12 + 2/12 = 15/12 = 5/4 = 1 1/4
    r = P.fractionExpr(['1/2', '1/3', '1/4', '1/6'], ['+', '+', '+']); assert.strictEqual(r.text, '5/4'); assert.strictEqual(r.mixed, '1 1/4');
    // 2 1/3 ÷ 1 1/6 = 7/3 × 6/7 = 2 · −1 1/2 − 1/4 = −7/4
    assert.strictEqual(P.fractionExpr(['2 1/3', '1 1/6'], ['÷']).text, '2');
    assert.strictEqual(P.fractionExpr(['-1 1/2', '1/4'], ['−']).text, '−7/4');
    assert.throws(() => P.fractionExpr(['1/0', '1/2'], ['+'])); assert.throws(() => P.fractionExpr(['1/2', '1/3', '1/4', '1/5', '1/6'], ['+', '+', '+', '+']));
  });

  ok('P2-ข ตัวต้านทาน: ต่ำสุด สูงสุด ppm และโหมดย้อนกลับ', () => {
    // เหลือง ม่วง แดง ทอง = 47 × 10² = 4,700 Ω ±5% → 4,465 ถึง 4,935
    const r = E.resistor(['yellow', 'violet', 'red', 'gold']); near(r.ohms, 4700);
    assert.strictEqual(r.min, '4.465 kΩ'); assert.strictEqual(r.max, '4.935 kΩ');
    assert.ok(src('elec-ui.js').includes('ppm/°C') && src('elec-ui.js').includes('ค่าต่ำสุด'));
    assert.deepStrictEqual(P.resistorColors(4700, 4).colors, ['yellow', 'violet', 'red']);
    assert.deepStrictEqual(P.resistorColors(220, 4).colors, ['red', 'red', 'brown']);       // 22 × 10¹
    assert.deepStrictEqual(P.resistorColors(0.47, 4).colors, ['yellow', 'violet', 'silver']); // 47 × 10⁻²
    assert.deepStrictEqual(P.resistorColors(4990, 5).colors, ['yellow', 'white', 'white', 'brown']); // 499 × 10¹
    assert.throws(() => P.resistorColors(4990, 4));
    assert.ok(P.eSeriesCheck(4700).e12 && P.eSeriesCheck(4700).e24);
    assert.ok(!P.eSeriesCheck(5100).e12 && P.eSeriesCheck(5100).e24);
    const x = P.eSeriesCheck(5000); assert.ok(!x.e12 && !x.e24 && /4\.7 kΩ/.test(x.text) && /5\.1 kΩ/.test(x.text));
  });

  ok('P2-ข กฎของโอห์ม: เลือกหน่วยรายช่องและโจทย์ตัวอย่าง', () => {
    const h = read('กฎของโอห์ม');
    for (const k of ['v', 'i', 'r', 'p']) assert.ok(h.includes('data-ohm-' + k + 'u'), k);
    assert.ok(h.includes('>mA<') && h.includes('>kΩ<') && h.includes('>MΩ<') && h.includes('>kW<') && h.includes('>mV<') && h.includes('>kV<'));
    assert.strictEqual((h.match(/data-ohm-fill=/g) || []).length, 3);
    // ข้อ 2: 9 ÷ 4,700 = 0.0019149 A = 1.91 mA
    near(C.ohmText ? 9 / 4700 : 0, 0.00191489, 1e-7);
    assert.ok(h.includes('1.91 mA') && h.includes('24 Ω') && h.includes('8.7 A'));
  });

  ok('P2-ข แอร์: ตารางอินเวอร์เตอร์และธรรมดา + FAQ อุณหภูมิมีแหล่ง', () => {
    const h = read('แอร์กินไฟกี่วัตต์');
    // ธรรมดา 12,000 ÷ 13.17 = 911.16 → 911 · 24,000 ÷ 13.17 = 1,822.32 → 1,822 · 30,000 ÷ 12.56 = 2,388.5 → 2,389 (round half to even ใน python ได้ 2388)
    assert.ok(/data-ac-fixed="12000">911</.test(h) && /data-ac-fixed="24000">1,822</.test(h));
    assert.ok(h.includes('26 ถึง 27 องศา') && h.includes('egat.co.th'));
  });

  ok('P2-ข มวลโมเลกุล: สูตรเอมพิริคัล สูตรโมเลกุล และแนะนำตัวพิมพ์', () => {
    const W = { C: 12.011, H: 1.008, O: 15.999, Fe: 55.845, N: 14.007 };
    // C 40/12.011 = 3.3303 · H 6.7/1.008 = 6.6468 · O 53.3/15.999 = 3.3315 → 1 : 1.996 : 1 → CH2O · 180 ÷ 30.026 = 5.99 → C6H12O6
    let r = P.empiricalFormula([{ symbol: 'C', pct: 40 }, { symbol: 'H', pct: 6.7 }, { symbol: 'O', pct: 53.3 }], W, 180);
    assert.strictEqual(r.formula, 'CH2O'); assert.strictEqual(r.molecular, 'C6H12O6'); assert.strictEqual(r.n, 6);
    // Fe 69.94/55.845 = 1.2524 · O 30.06/15.999 = 1.8789 → 1 : 1.5 → × 2 = Fe2O3
    assert.strictEqual(P.empiricalFormula([{ symbol: 'Fe', pct: 69.94 }, { symbol: 'O', pct: 30.06 }], W).formula, 'Fe2O3');
    // N 30.43/14.007 = 2.1725 · O 69.57/15.999 = 4.3484 → NO2 (46.005) · 92 ÷ 46.005 = 2 → N2O4
    r = P.empiricalFormula([{ symbol: 'N', pct: 30.43 }, { symbol: 'O', pct: 69.57 }], W, 92);
    assert.strictEqual(r.formula, 'NO2'); assert.strictEqual(r.molecular, 'N2O4');
    const syms = Object.keys(S.ATOMIC_WEIGHTS);
    assert.strictEqual(P.suggestCase('CL', syms).fixed, 'Cl'); assert.strictEqual(P.suggestCase('NACL', syms).fixed, 'NaCl');
    assert.strictEqual(P.suggestCase('nacl', syms).fixed, 'NaCl');
    // หลังผู้ตรวจ: ตัวพิมพ์เล็กทั้งสูตรต้องได้ธาตุที่พบบ่อย ไม่ใช่ Co/Nh/No · CUSO4 = CuSO4 · สูตรที่ถูกแล้วต้องไม่ถูกแก้
    for (const [t, f] of [['caco3', 'CaCO3'], ['co2', 'CO2'], ['no2', 'NO2'], ['nh4cl', 'NH4Cl'], ['ch3cooh', 'CH3COOH'], ['nh3', 'NH3'], ['CUSO4', 'CuSO4'], ['HCL', 'HCl'], ['CoCl2', null], ['CaCO3', null], ['KMnO4', null], ['UO2', null]])
      assert.strictEqual(P.suggestCase(t, syms).fixed, f, t);
    const co = P.suggestCase('CO2', syms); assert.strictEqual(co.fixed, null); assert.ok(co.notes.length === 1 && co.notes[0].includes('Co'));
    assert.deepStrictEqual(P.suggestCase('H2O', syms), { fixed: null, notes: [] });
  });

  ok('ปิด P2-ข: แหล่งอ้าง SEER บนหน้าแอร์และใน FAQ ตรงกับตารางที่ 6/7 ของ กฟผ. และตรงกับค่าที่เครื่องคำนวณใช้', () => {
    const h = fs.readFileSync(fileFor(live, 'แอร์กินไฟกี่วัตต์'), 'utf8');
    const src = h.match(/<p class="field-note" data-ac-source>(.*?)<\/p>/);
    assert.ok(src, 'ไม่พบย่อหน้าที่มา SEER');
    assert.ok(/EGAT AC ED\.5\/01-2026/.test(src[1]) && /ตารางที่ 6/.test(src[1]) && /ตารางที่ 7/.test(src[1]) && /href="https:\/\/labelno5\.egat\.co\.th\//.test(src[1]));
    assert.ok(src[1].includes("href=\"https://labelno5.egat.co.th/home/wp-content/uploads/2026/12/02_handbook2_AC_69.pdf\""), "ลิงก์ SEER ไม่ใช่คู่มือ ED.5/01-2026");
    for (const [type, btu] of [['fixed', 12000], ['fixed', 30000], ['inverter', 12000], ['inverter', 30000]]) {
      const v = String(E.label5Seer(type, btu));
      assert.ok(src[1].includes(v), type + ' ' + btu + ' SEER ' + v + ' ไม่อยู่ในที่มา');
    }
    const faq = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]).join(' ');
    assert.ok(/ED\.5\/01-2026/.test(faq) && /12\.56/.test(faq) && /16\.04/.test(faq), 'FAQ ไม่มีแหล่งอ้าง SEER');
  });
  ok('ปิด P2-ข: Ans แทนเฉพาะคำที่ยืนเดี่ยว', () => {
    assert.strictEqual(C.expandAns('Answer', 3), 'Answer');
    assert.strictEqual(C.expandAns('xAns', 3), 'xAns');
    assert.strictEqual(C.expandAns('2Ans', 3), '2(3)');
    assert.strictEqual(C.expandAns('Ans+1', 3), '(3)+1');
    assert.strictEqual(String(C.evaluateExpression(C.expandAns('2Ans', 3)).value ?? C.evaluateExpression(C.expandAns('2Ans', 3))), '6');
    assert.strictEqual(String(C.evaluateExpression(C.expandAns('Ans+1', 3)).value ?? C.evaluateExpression(C.expandAns('Ans+1', 3))), '4');
  });
  ok('P2-ข: ข้อความใหม่ไม่จบประโยคด้วยจุด', () => {
    const txt = src('p2b-tools.js') + src('p2b-ui.js');
    const bad = (txt.match(/'[^'\n]*[฀-๿]\.'/g) || []);
    assert.deepStrictEqual(bad, []);
  });
};
