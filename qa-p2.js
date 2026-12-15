// ตัวตรวจชุด P2 (15 Dec 2026) · ค่าอ้างอิงคิดมือ เขียนไว้ในคอมเมนต์ ไม่ได้ใช้ผลของโค้ดเป็นค่าคาดหวัง
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const P = require('./p2-tools.js'), C = require('./calc-core.js');
  const read = s => fs.readFileSync(fileFor(live, s), 'utf8');
  const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
  const P2_PAGES = ['ตรีโกณมิติ', 'แปลงหน่วย', 'ไร่-งาน-ตารางวา', 'ส่วนเบี่ยงเบนมาตรฐาน', 'ครน-หรม', 'คิดเปอร์เซ็นต์', 'คำนวณค่าน้ำมัน', 'คำนวณค่าไฟ'];

  ok('P2: ทุกหน้าในชุดโหลด p2-tools.js และ p2-ui.js', () => {
    for (const s of P2_PAGES) { const h = read(s); assert.ok(h.includes('p2-tools.js?v=') && h.includes('p2-ui.js?v='), s); }
    assert.ok(!read('ถอด-vat').includes('p2-ui.js'), 'หน้าอื่นไม่ต้องโหลด');
  });

  ok('P2 ตรีโกณ: สูตรเฮรอนและรูปตามสัดส่วน', () => {
    // 3-4-5: s = 6, √(6·3·2·1) = 6 · 7-8-9: s = 12, √(12·5·4·3) = √720 = 26.8328
    near(P.heron(3, 4, 5).area, 6); near(P.heron(7, 8, 9).area, 26.8328);
    assert.throws(() => P.heron(1, 2, 3)); // ไม่เป็นสามเหลี่ยม
    const svg = P.triangleSvg({ a: 3, b: 4, c: 5, A: 36.8699, B: 53.1301, C: 90 });
    assert.ok(/<svg[^>]*viewBox="0 0 320 220"/.test(svg) && svg.includes('class="tri-shape"'));
    const ui = fs.readFileSync(path.join(__dirname, 'set3-ui.js'), 'utf8');
    assert.ok(ui.includes('triExtra(s)') && ui.includes('C: 90 })'), 'ผูกรูปกับทั้งสามเหลี่ยมมุมฉากและทั่วไป');
  });

  ok('P2 แปลงหน่วย: หน่วยไทยตาม พ.ร.บ. 2542 และความจุข้อมูลสองฐาน', () => {
    // คืบ ¼ ม. ศอก ½ ม. วา 2 ม. เส้น 40 ม. → 1 เส้น = 20 วา = 80 ศอก = 160 คืบ
    near(C.convertUnit(1, 'length', 'sen', 'wa'), 20); near(C.convertUnit(1, 'length', 'sen', 'sok'), 80);
    near(C.convertUnit(1, 'length', 'wa', 'khuep'), 8); near(C.convertUnit(1, 'length', 'sok', 'm'), 0.5);
    // 1 GB = 10⁹ ÷ 2³⁰ = 0.931323 GiB · 1 MiB = 1,048,576 B · 1 B = 8 bit
    near(C.convertUnit(1, 'data', 'GB', 'GiB'), 0.931323, 1e-6); near(C.convertUnit(1, 'data', 'MiB', 'B'), 1048576); near(C.convertUnit(1, 'data', 'B', 'bit'), 8);
    const h = read('แปลงหน่วย');
    assert.ok(h.includes('value="data"') && h.includes('2dit.pdf') && h.includes('ฐาน 1,024'));
  });

  ok('P2 ไร่-งาน-ตารางวา: กว้างยาว ข้อความ 2-1-50 ทด ราคา เฮกตาร์ เอเคอร์', () => {
    // 40 × 50 = 2,000 ตร.ม. ÷ 4 = 500 วา = 1 ไร่ 1 งาน · 0.2 ฮา · 2000 ÷ 4046.8564224 = 0.494211 เอเคอร์
    const r = P.raiFromRect(40, 50);
    assert.deepStrictEqual([r.rai, r.ngan, r.wa], [1, 1, 0]); near(r.hectare, 0.2); near(r.acre, 0.494211, 1e-6);
    near(P.raiFromText('2-1-50').totalWa, 950); // 800 + 100 + 50
    const t = P.raiFromText('0-5-120'); assert.deepStrictEqual([t.rai, t.ngan, t.wa], [1, 2, 20]); // 620 วา
    near(P.landPrice(620, 25000).total, 15500000);
    assert.throws(() => P.raiFromText('abc'));
    assert.ok(read('ไร่-งาน-ตารางวา').includes('data-p2-area-rect') && read('ไร่-งาน-ตารางวา').includes('data-p2-rnw'));
  });

  ok('P2 SD: ประชากรหาร N ตัวอย่างหาร n − 1 พร้อมตาราง', () => {
    // 2,4,4,4,5,5,7,9: x̄ 5, Σ(x−x̄)² = 9+1+1+1+0+0+4+16 = 32 → σ² 4 σ 2 · s² 32/7 = 4.571429 s 2.13809
    const p = P.sdTable([2, 4, 4, 4, 5, 5, 7, 9], 'pop'), s = P.sdTable([2, 4, 4, 4, 5, 5, 7, 9], 'sample');
    near(p.mean, 5); near(p.ss, 32); near(p.variance, 4); near(p.sd, 2); near(s.variance, 4.571429); near(s.sd, 2.13809);
    assert.strictEqual(p.rows.length, 8); near(p.rows[0].d, -3); near(p.rows[0].d2, 9);
    assert.throws(() => P.sdTable([5], 'sample'));
    assert.ok(read('ส่วนเบี่ยงเบนมาตรฐาน').includes('data-sd-mode'));
  });

  ok('P2 ครน-หรม: หารสั้นและแยกตัวประกอบ + โจทย์ 2 ข้อ', () => {
    // 12,18,24: ÷2 → 6,9,12 ÷3 → 2,3,4 → ห.ร.ม. 6 · ค.ร.น. = 2·3·2·1·3·2 = 72
    assert.strictEqual(P.shortDivGcd([12, 18, 24]).gcd, 6); assert.strictEqual(P.shortDivLcm([12, 18, 24]).lcm, 72);
    assert.strictEqual(P.shortDivLcm([8, 9]).lcm, 72); assert.strictEqual(P.shortDivGcd([24, 36]).gcd, 12); assert.strictEqual(P.shortDivLcm([6, 8]).lcm, 24);
    assert.ok(P.factorGcdLcm([12, 18]).lines.some(l => l.includes('12 = 2² × 3')));
    const h = read('ครน-หรม'); assert.ok(h.includes('data-p2-fill="24,36"') && h.includes('data-p2-fill="6,8"'));
  });

  ok('P2 เปอร์เซ็นต์: หาเลขเต็ม กำไร ขาดทุน', () => {
    near(P.baseFromPercent(50, 25).base, 200); // 50 × 100 ÷ 25
    const g = P.profitLoss(120, 150), l = P.profitLoss(120, 90);
    assert.strictEqual(g.kind, 'profit'); near(g.pct, 25); // 30 ÷ 120
    assert.strictEqual(l.kind, 'loss'); near(Math.abs(l.pct), 25);
  });

  ok('P2 ค่าน้ำมัน: ลิตรต่อ 100 กม. ย้อนกลับ และตาราง ECO Sticker', () => {
    // 300 กม. × 6.5 ÷ 100 = 19.5 ลิตร × 40 = 780 · 300 ÷ 15 = 20 ลิตร · 450 ÷ 30 = 15 กม./ลิตร = 6.6667 ล./100
    near(P.fuelTrip(300, 6.5, 'l100', 40).litres, 19.5); near(P.fuelTrip(300, 6.5, 'l100', 40).cost, 780);
    near(P.fuelTrip(300, 15, 'kmpl', 40).litres, 20);
    const e = P.fuelEconomy(450, 30); near(e.kmpl, 15); near(e.l100, 6.6667);
    const h = read('คำนวณค่าน้ำมัน'); assert.ok(h.includes('data-fuel-unit') && h.includes('data-p2-fuel-rev') && h.includes('ecosticker.go.th') && h.includes('UN R101'));
  });

  ok('P2 ค่าไฟ: รวมหลายเครื่องแล้วคิดบิลอัตราก้าวหน้า', () => {
    const h = read('คำนวณค่าไฟ');
    assert.ok(h.includes('data-p2-appl') && h.includes('data-p2-row-tpl') && h.includes('data-p2-type'));
    // ค่าตั้งต้น: 1000×8×30/1000 = 240 · 150×24×30/1000 = 108 · 10×5×6×30/1000 = 9 → 357 หน่วย
    const rows = [...h.matchAll(/data-p2-aw inputmode="decimal" value="(\d+)".*?data-p2-ah inputmode="decimal" value="(\d+)".*?data-p2-aq inputmode="numeric" value="(\d+)"/g)].slice(0, 3);
    assert.strictEqual(rows.reduce((t, m) => t + m[1] * m[2] * m[3] * 30 / 1000, 0), 357);
    const ui = fs.readFileSync(path.join(__dirname, 'p2-ui.js'), 'utf8');
    assert.ok(ui.includes('BillTools.bill(units'), 'ใช้ฟังก์ชันบิลจริงตัวเดียวกับเครื่องคิดบิล');
  });
};
