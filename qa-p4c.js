// P4 กลุ่ม ค (15 Dec 2026): ค่าอ้างอิงคิดแยกด้วยมือ/สูตรตรง ไม่ได้มาจากโค้ดที่ทดสอบ
const assert = require('assert');
const fs = require('fs');
module.exports = (ok, live, fileFor) => {
  const A = require('./p4c-ui.js');
  const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol || 1e-6) * Math.max(1, Math.abs(b)), (msg || '') + ' ได้ ' + a + ' ควรเป็น ' + b);
  ok('P4C ค่าอ้างอิงตัวเก็บประจุ วงล้อโอห์ม ค่าไฟ TOU (≥ 10 กรณี)', () => {
    const q = A.capCharge(100, 12); near(q.Q_uC, 1200); near(q.E_J, 0.0072);           // Q = CV, E = ½CV²
    const q2 = A.capCharge(4.7, 230); near(q2.Q_uC, 1081); near(q2.E_J, 0.5 * 4.7e-6 * 230 * 230);
    const s = A.capSeries([10, 22, 47], 12); near(s.Ceq_uF, 1 / (1 / 10 + 1 / 22 + 1 / 47)); // 5.99768
    near(s.volts[0], 7.19722, 1e-5); near(s.volts[1], 3.27146, 1e-5); near(s.volts[2], 1.53132, 1e-5);
    near(s.volts.reduce((a, b) => a + b, 0), 12);
    const r = A.rc(10000, 100, 12, 1, 'charge'); near(r.tau, 1); near(r.v, 12 * (1 - Math.exp(-1)));
    near(A.rc(1000, 470, 9, 0.94, 'discharge').v, 9 * Math.exp(-2));                    // τ = 0.47 s, t = 2τ
    near(A.ohmWheel('P=VI', { V: 230, I: 5 }).value, 1150);
    near(A.ohmWheel('R=V²/P', { V: 230, P: 1150 }).value, 46);
    // TOU 150 หน่วย On + 350 หน่วย Off อัตราแรงดันต่ำ: (869.73 + 922.915) + 24.62 + Ft 500 × 0.1623, VAT 7%
    const t = A.touBill(150, 350, { on: 5.7982, off: 2.6369, service: 24.62 }, 0.1623, 0.07);
    near(t.energy, 1792.645); near(t.total, (1792.645 + 24.62 + 81.15) * 1.07, 1e-6);
  });
  ok('P4C ค่าอ้างอิงสมการกำลังสี่ อสมการ เลขฐาน 2-16 (≥ 10 กรณี)', () => {
    assert.deepStrictEqual(A.quartic(1, 0, -5, 0, 4).real, [-2, -1, 1, 2]);
    assert.deepStrictEqual(A.quartic(1, 0, -10, 0, 9).real, [-3, -1, 1, 3]);
    assert.deepStrictEqual(A.quartic(1, 0, 0, 0, 1).real, []);
    assert.deepStrictEqual(A.quartic(1, -10, 35, -50, 24).real.map(x => Math.round(x * 1e9) / 1e9), [1, 2, 3, 4]); // (x−1)(x−2)(x−3)(x−4)
    assert.strictEqual(A.inequality('quad', 'lt', 1, -5, 6).text, '2 < x < 3');
    assert.ok(/x ≤ 1 หรือ x ≥ 4/.test(A.inequality('quad', 'ge', 1, -5, 4).text));
    assert.ok(/x < 2/.test(A.inequality('linear', 'gt', -2, 4).text));
    assert.ok(/ทุกจำนวนจริง/.test(A.inequality('quad', 'gt', 1, 0, 1).text));
    assert.ok(/x = 1/.test(A.inequality('quad', 'le', 1, -2, 1).text));
    const b = A.allBases('255', 10).rows, g = n => b.find(x => x.base === n).text;
    assert.strictEqual(b.length, 15);
    for (let n = 2; n <= 16; n++) assert.strictEqual(g(n).toLowerCase(), (255).toString(n), 'ฐาน ' + n);
    assert.strictEqual(A.allBases('FF', 16).decimal, '255');
  });
  ok('P4C ค่าอ้างอิงวงกลมหนึ่งหน่วย นิ้ว TDEE (≥ 10 กรณี)', () => {
    const u = A.unitCircle(150); assert.strictEqual(u.exact.sin, '1/2'); assert.strictEqual(u.exact.cos, '−√3/2'); assert.strictEqual(u.radText, '5π/6');
    assert.strictEqual(A.unitCircle(45).exact.sin, '√2/2'); assert.strictEqual(A.unitCircle(270).exact.cos, '0');
    assert.strictEqual(A.inchFraction(14.6, 16).text, '5 3/4"');
    assert.strictEqual(A.inchFraction(2.54, 16).text, '1"');
    near(A.fractionToCm('5 3/4').cm, 14.605); near(A.fractionToCm('1/2').cm, 1.27);
    const im = A.imperial(154, 5, 9); near(im.kg, 154 * 0.45359237); near(im.cm, 175.26);
    near(A.imperial(200, 6, 0).cm, 182.88);
    const m = A.macros(2000, 1500, 15, 30, 55); near(m.protein_g, 75); near(m.fat_g, 600 / 9); near(m.carb_g, 275);
    assert.throws(() => A.macros(1400, 1500, 15, 30, 55), /BMR/);
    // ผู้ตรวจกลุ่ม ค: R ติดลบต้องแจ้ง, ข้อความบอกช่องที่ผิด
    assert.throws(() => A.ohmWheel('R=V/I', { V: -10, I: 5 }), /ติดลบ/);
    assert.throws(() => A.ohmWheel('R=P/I²', { P: -10, I: 5 }), /ติดลบ/);
    assert.ok(/คาร์โบไฮเดรต 70%/.test(A.macros(2000, 1500, 10, 20, 70).warnings.join()));  // ปิดงาน P4: นอกช่วงเตือน ไม่ปฏิเสธ
  });
  ok('P4C หน้าเดิม: สคริปต์ p4c โหลด หมวดกำลังในแปลงหน่วย โจทย์วงจร 3 ข้อ FAQ ไฟบ้าน ราคาน้ำมันมีวันที่', () => {
    const page = s => fs.readFileSync(fileFor(live, s), 'utf8');
    ['ตัวเก็บประจุ', 'กฎของโอห์ม', 'ค่าสีตัวต้านทาน', 'คำนวณค่าไฟ', 'แก้สมการ', 'แปลงเลขฐาน', 'ส่วนเบี่ยงเบนมาตรฐาน', 'ตรีโกณมิติ', 'นิ้ว-เป็น-เซนติเมตร', 'คำนวณ-tdee', 'คำนวณค่าน้ำมัน'].forEach(s => assert.ok(/assets\/p4c-ui\.js/.test(page(s)), s));
    assert.ok(/assets\/p4c-ui\.js/.test(fs.readFileSync(fileFor(live, ''), 'utf8')), 'หน้าแรก');
    assert.ok(/<option value="power">กำลัง<\/option>/.test(page('แปลงหน่วย')));
    const c = page('วงจรอนุกรม-ขนาน');
    assert.strictEqual((c.match(/โจทย์ [123]:/g) || []).length >= 3, true);
    assert.ok(/ทำไมไฟบ้านต่อแบบขนาน/.test(c) && /"name": ?"ทำไมไฟบ้านต่อแบบขนาน"/.test(c), 'FAQ + JSON-LD');
    const oil = fs.readFileSync(require('path').join(live, 'assets', 'oil-data.js'), 'utf8');
    const box = { window: {} }; require('vm').runInNewContext(oil, box); const d = box.window.OilData;
    if (d) { assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(d.date)); assert.ok(d.prices.length >= 3 && d.prices.every(p => p.price > 10 && p.price < 100)); assert.ok(/eppo\.go\.th/.test(d.source.url)); }
    const tariff = JSON.parse(fs.readFileSync('data/elec-tariff.json', 'utf8'));
    assert.ok(tariff.tou && tariff.tou.low.on === 5.7982 && tariff.tou.low.off === 2.6369 && tariff.tou.high.on === 5.1135);
  });
  ok('P4 ปิดงาน: แปลงหน่วยช่องว่างไม่นับเป็น 0 ค่าใหญ่เกินบอกเหตุผล ราคาน้ำมันดึงไม่ได้ยังเขียน oil-data.js จากข้อมูลเดิม', () => {
    const K = require('./calc-core.js'); const C = K.CalcCore || K;
    for (const v of ['', '   ', null]) assert.throws(() => C.convertUnit(v, 'length', 'km', 'm'), /ช่องว่างไม่นับเป็นศูนย์/);
    assert.throws(() => C.convertUnit('1e400', 'length', 'km', 'm'), /ใหญ่เกิน.*10³⁰⁸/);
    assert.throws(() => C.convertUnit('1e306', 'length', 'km', 'mm'), /ใหญ่เกิน/);
    assert.strictEqual(C.convertUnit('0', 'length', 'km', 'm'), 0);
    // การ์ดสารอาหาร: นอกช่วง DRI ไทย 2563 ยังได้กรัม + คำเตือน · ติดลบ ผลรวมไม่ใช่ 100 ต่ำกว่า BMR ยังปฏิเสธ (2000 kcal: 20% → 400/4 = 100 g, 30% → 600/9 ≈ 66.67 g, 50% → 1000/4 = 250 g)
    { const r = A.macros(2000, 1500, 20, 30, 50); near(r.protein_g, 100); near(r.fat_g, 600 / 9); near(r.carb_g, 250); assert.strictEqual(r.warnings.length, 1); assert.ok(/โปรตีน 20%/.test(r.warnings[0])); }
    assert.strictEqual(A.macros(2000, 1500, 15, 30, 55).warnings.length, 0);
    assert.throws(() => A.macros(2000, 1500, -5, 55, 50), /ไม่ติดลบ/); assert.throws(() => A.macros(2000, 1500, 20, 30, 40), /100%/); assert.throws(() => A.macros(1000, 1500, 15, 30, 55), /BMR/);
    assert.throws(() => C.convertUnit('1e308', 'temp', 'c', 'f'), /ใหญ่เกิน/); assert.strictEqual(C.convertUnit('100', 'temp', 'c', 'f'), 212);
    assert.strictEqual(C.convertUnit('2.5', 'length', 'km', 'm'), 2500);
    // fetch_oil: API ใช้ไม่ได้ -> ใช้ข้อมูลเดิม (วันที่เดิม) และ --js ยังเขียนไฟล์ได้ (workflow ไม่ล้ม)
    const cp = require('child_process'), os = require('os'), path = require('path');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kidlek-oil-'));
    try {
      const out = path.join(d, 'oil-data.js');
      const py = "import sys, shutil, pathlib; sys.path.insert(0, 'tools'); import fetch_oil as F; F.API = 'https://127.0.0.1:9/none'; " +
        "shutil.copy('data/oil-prices.json', sys.argv[1]); F.OUT = pathlib.Path(sys.argv[1]); F.write_js(F.refresh(lambda m: None), sys.argv[2])";
      cp.execFileSync('python', ['-I', '-c', py, path.join(d, 'oil.json'), out], { cwd: __dirname, timeout: 60000 });
      const box = { window: {} }; require('vm').runInNewContext(fs.readFileSync(out, 'utf8'), box);
      const want = JSON.parse(fs.readFileSync('data/oil-prices.json', 'utf8'));
      assert.strictEqual(box.window.OilData.date, want.date); assert.strictEqual(box.window.OilData.prices.length, want.prices.length);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
};
