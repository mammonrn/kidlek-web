// ตัวตรวจหน้าเครื่องมือไฟฟ้า (14 Dec 2026): แอร์กินไฟกี่วัตต์ + ค่าสีตัวต้านทาน
// ค่าอ้างอิงเขียนมือจากแหล่งต้นฉบับ ไม่ได้คำนวณด้วย elec-tools.js
//  - SEER ขั้นต่ำฉลากเบอร์ 5: กฟผ. labelno5.egat.co.th 02_brief_ac.pdf (เริ่ม 1 ม.ค. 2567)
//  - รหัสสีตัวต้านทาน: IEC 60062:2016
//  - ขนาดสายไฟ (15 Dec 2026): ตารางที่ 5-20 วสท. 2556 พิมพ์ซ้ำใน 2 แหล่ง พิมพ์ค่าแยกกันด้านล่าง
//    คำตอบของกรณีอ้างอิงคิดมือ: I = P/(V·PF) หรือ P/(√3·V·PF) → สายเล็กสุดที่ Iz ≥ I และมีเบรกเกอร์ In โดย I ≤ In ≤ Iz
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const E = require('./elec-tools.js');
  const read = s => fs.readFileSync(fileFor(live, s), 'utf8');

  ok('ค่าไฟแบบบิลจริง: อัตราในไฟล์ตรงประกาศ และค่าบิลตรงค่าที่คิดมือ', () => {
    // อัตราพิมพ์มือจากหน้า กฟน. ประเภทที่ 1 (เริ่มค่าไฟเดือน ก.ย. 2569) และ PDF กฟภ. Electricity_Tariff_SEP_2026_3.pdf ซึ่งตรงกันทุกขั้น
    // Ft 16.23 สตางค์ จากหน้า Ft ของ กฟภ. (ม.ค.-เม.ย. 2570) และ PDF Ft ก.ย.-ธ.ค. 2569
    const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'elec-tariff.json'), 'utf8'));
    assert.deepStrictEqual(T.t11, { steps: [[15, 2.3488], [25, 2.9882], [200, 3], [400, 4.1584], [null, 4.3583]], service: 8.19 });
    assert.deepStrictEqual(T.t12, { steps: [[200, 3], [400, 4.1584], [null, 4.3583]], service: 24.62 });
    assert.strictEqual(T.ft, 0.1623); assert.strictEqual(T.vat, 0.07); assert.strictEqual(T.effective, 'กันยายน 2569');
    const B = require('./bill-tools.js');
    // คิดมือ: 1.2 300 หน่วย = 200×3 + 100×4.1584 = 1,015.84 + 24.62 = 1,040.46 · Ft 300×0.1623 = 48.69 · VAT (1,089.15)×7% = 76.24 · รวม 1,165.39
    // 1.1 100 หน่วย = 15×2.3488 + 10×2.9882 + 75×3 = 290.114→290.11 + 8.19 = 298.30 · Ft 16.23 · VAT 314.53×7% = 22.0171→22.02 · รวม 336.55
    // 1.2 500 หน่วย = 600 + 200×4.1584 + 100×4.3583 = 1,867.51 + 24.62 = 1,892.13 · Ft 81.15 · VAT 1,973.28×7% = 138.1296→138.13 · รวม 2,111.41
    // 1.2 0 หน่วย = ค่าบริการ 24.62 · VAT 1.7234→1.72 · รวม 26.34
    const cases = [[300, 't12', 1015.84, 1040.46, 48.69, 76.24, 1165.39], [100, 't11', 290.11, 298.30, 16.23, 22.02, 336.55],
      [500, 't12', 1867.51, 1892.13, 81.15, 138.13, 2111.41], [0, 't12', 0, 24.62, 0, 1.72, 26.34]];
    for (const [u, t, en, base, ft, vat, total] of cases) {
      const r = B.bill(u, t, T);
      assert.deepStrictEqual([r.energy, r.base, r.ft, r.vat, r.total], [en, base, ft, vat, total], u + ' ' + t);
    }
    // Ft ที่ผู้ใช้กรอกเอง: 300 หน่วย 1.2 Ft 20 สตางค์ = 60.00 · VAT (1,040.46+60)×7% = 77.0322→77.03 · รวม 1,177.49
    assert.deepStrictEqual([B.bill(300, 't12', T, 0.20).ft, B.bill(300, 't12', T, 0.20).total], [60, 1177.49]);
    assert.throws(() => B.bill(300, 't12', T, NaN), /กรอกค่า Ft/); assert.throws(() => B.bill(300, 't12', T, 16.23), /ระหว่าง/); assert.strictEqual(B.bill(100, 't12', T, -0.1).ft, -10);
    assert.ok(/1\.2/.test(B.bill(200, 't11', T).warning) && /1\.1/.test(B.bill(120, 't12', T).warning));
    assert.strictEqual(B.bill(120, 't11', T).warning, ''); assert.strictEqual(B.bill(300, 't12', T).warning, '');
    assert.ok(/150/.test(B.extra(168.7, 50, 't11', T).withAppliance.warning));
    assert.throws(() => B.bill(-1, 't12', T), /ติดลบ/); assert.throws(() => B.bill(NaN, 't12', T), /ตัวเลข/);
    // แอร์ 168.7 หน่วย บ้านใช้ไฟอื่น 200 หน่วย ประเภท 1.2: บิล 368.7 หน่วย = 600 + 168.7×4.1584 = 1,301.52 (1,301.522) + 24.62 = 1,326.14 · Ft 59.84 · VAT 1,385.98×7% = 97.0186→97.02 · รวม 1,483.00
    // บิล 200 หน่วย = 624.62 + Ft 32.46 + VAT 657.08×7% = 45.9956→46.00 = 703.08 · ส่วนของแอร์ = 779.92
    const x = B.extra(168.7, 200, 't12', T);
    assert.deepStrictEqual([x.withAppliance.total, x.without.total, x.extra], [1483.00, 703.08, 779.92]);
  });

  ok('หน้าค่าไฟและหน้าแอร์: มีโหมดบิลจริง แหล่งข้อมูล วันมีผล และสคริปต์ครบตามลำดับ', () => {
    for (const slug of ['คำนวณค่าไฟ', 'แอร์กินไฟกี่วัตต์']) {
      const h = read(slug);
      const order = ['tariff-data.js', 'bill-tools.js', 'bill-ui.js'].map(f => h.indexOf(f));
      assert.ok(order.every(i => i > 0) && order[0] < order[1] && order[1] < order[2], slug + ' ลำดับสคริปต์');
      assert.ok(h.includes('data-tariff-source') && h.includes('มีผลตั้งแต่ค่าไฟฟ้าประจำเดือนกันยายน 2569') && h.includes('16.23 สตางค์ต่อหน่วย'), slug + ' แหล่งข้อมูล');
      assert.ok(h.includes('https://www.mea.or.th/our-services/service-rates/other/D5xEaEwgU') && h.includes('https://www.pea.co.th/our-services/tariff/ft'), slug + ' ลิงก์ประกาศ');
    }
    assert.ok(read('คำนวณค่าไฟ').includes('data-bill-tool') && read('คำนวณค่าไฟ').includes('data-bill-type') && /data-bill-ft[^>]*value="16.23"/.test(read('คำนวณค่าไฟ')));
    assert.ok(read('แอร์กินไฟกี่วัตต์').includes('data-ac-mode') && read('แอร์กินไฟกี่วัตต์').includes('data-ac-other'));
    const td = fs.readFileSync(path.join(live, 'assets', 'tariff-data.js'), 'utf8');
    const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'elec-tariff.json'), 'utf8'));
    assert.deepStrictEqual(JSON.parse(td.slice(td.indexOf('=') + 1, td.lastIndexOf(';'))), T);
  });

  ok('ช่องตัวเลข: 4,7 ไม่ถูกอ่านเป็น 47 แต่ 12,000 และ 1,200.5 อ่านได้ (ทั้ง elec และ set3)', () => {
    for (const M of [E, require('./set3-tools.js')]) {
      assert.ok(isNaN(M.num('4,7')) && isNaN(M.num('1,20')));
      assert.strictEqual(M.num('12,000'), 12000); assert.strictEqual(M.num('1,200.5'), 1200.5); assert.strictEqual(M.num('−3'), -3);
    }
  });
  ok('SEER เบอร์ 5 ตรงเอกสาร กฟผ. และค่าไฟตั้งต้น 4 บาทเท่าหน้าค่าไฟ', () => {
    assert.deepStrictEqual(E.SEER_LABEL5.inverter.map(x => x.seer), [17.06, 16.04, 14.00]);
    assert.deepStrictEqual(E.SEER_LABEL5.fixed.map(x => x.seer), [13.17, 12.56, 10.00]);
    assert.deepStrictEqual(E.SEER_LABEL5.inverter.map(x => x.max), [27296, 40944, 61416]); // 8,000 / 12,000 / 18,000 W × 3.412
    assert.strictEqual(E.DEFAULT_RATE, 4);
    assert.ok(read('คำนวณค่าไฟ').includes('data-electric-rate') ? /data-electric-rate[^>]*value="4"/.test(read('คำนวณค่าไฟ')) : true);
  });

  // [btu, seer, ชม./วัน, วัน, บาท/หน่วย, วัตต์ที่แสดง, หน่วย, ค่าไฟ (ข้อความ)]
  const AC = [
    [9000, 17.06, 8, 30, 4, '528', '126.7', '506.80'], [12000, 17.06, 8, 30, 4, '703', '168.7', '674.80'],
    [15000, 17.06, 8, 30, 4, '879', '211', '844.00'], [18000, 17.06, 8, 30, 4, '1,055', '253.2', '1,012.80'],
    [24000, 17.06, 8, 30, 4, '1,407', '337.7', '1,350.80'], [30000, 16.04, 8, 30, 4, '1,870', '448.8', '1,795.20'],
    [36000, 16.04, 8, 30, 4, '2,244', '538.6', '2,154.40'], [12000, 13.17, 8, 30, 4, '911', '218.6', '874.40'],
    [9000, 13.17, 8, 30, 4, '683', '163.9', '655.60'], [18000, 13.17, 10, 30, 4, '1,367', '410.1', '1,640.40'],
    [12000, 17.06, 24, 30, 4, '703', '506.2', '2,024.80'], [12000, 17.06, 0, 30, 4, '703', '0', '0.00'],
    [12000, 20, 8, 30, 4, '600', '144', '576.00'], [12000, 17.06, 8, 31, 4, '703', '174.3', '697.20'],
    [12000, 17.06, 8, 30, 5, '703', '168.7', '843.50'], [12000, 17.06, 8, 30, 4.5, '703', '168.7', '759.15'],
    [12000, 17.06, 6.5, 30, 4, '703', '137.1', '548.40'], [25000, 25.5, 8, 30, 4, '980', '235.2', '940.80'],
    [48000, 14, 8, 30, 4, '3,429', '823', '3,292.00'], [9000, 17.06, 1, 1, 4, '528', '0.5', '2.00'],
    [13000, 18.5, 12, 30, 3.99, '703', '253.1', '1,009.87'], [60000, 10, 8, 30, 4, '6,000', '1,440', '5,760.00']
  ];
  ok('แอร์กินไฟ: ' + AC.length + ' กรณีอ้างอิง (BTU ÷ SEER, หน่วย, ค่าไฟ) และวิธีทำลงท้ายตรงกับผล', () => {
    for (const [b, s, h, d, r, w, k, c] of AC) {
      const x = E.acPower(b, s, h, d, r), id = [b, s, h, d, r].join('/');
      assert.deepStrictEqual([x.text.watt, x.text.kwh, x.text.cost], [w, k, c], id);
      assert.ok(x.steps[0].endsWith(w + ' วัตต์') && x.steps[1].endsWith(k + ' หน่วย') && x.steps[2].endsWith(c + ' บาท'), id);
      for (const st of x.steps) assert.ok(!/\.$/.test(st), st);
    }
    for (const bad of [[0, 17], [12000, 0], [12000, 17, 25, 30, 4], [12000, 17, 8, -1, 4], [NaN, 17, 8, 30, 4]])
      assert.throws(() => E.acPower(...bad), e => /[ก-๙]/.test(e.message));
    assert.strictEqual(E.label5Seer('inverter', 12000), 17.06); assert.strictEqual(E.label5Seer('inverter', 36000), 16.04);
    assert.strictEqual(E.label5Seer('fixed', 30000), 12.56); assert.strictEqual(E.label5Seer('inverter', 70000), null);
  });

  // [แถบสี, ข้อความค่า, ค่าคลาดเคลื่อน, ต่ำสุด, สูงสุด, tcr]
  const RES = [
    [['brown', 'black', 'red', 'gold'], '1 kΩ', '±5%', '0.95 kΩ', '1.05 kΩ', null],
    [['yellow', 'violet', 'red', 'gold'], '4.7 kΩ', '±5%', '4.465 kΩ', '4.935 kΩ', null],
    [['red', 'red', 'brown', 'gold'], '220 Ω', '±5%', '209 Ω', '231 Ω', null],
    [['brown', 'black', 'orange', 'gold'], '10 kΩ', '±5%', '9.5 kΩ', '10.5 kΩ', null],
    [['brown', 'black', 'yellow', 'silver'], '100 kΩ', '±10%', '90 kΩ', '110 kΩ', null],
    [['brown', 'black', 'green', 'gold'], '1 MΩ', '±5%', '0.95 MΩ', '1.05 MΩ', null],
    [['orange', 'orange', 'brown', 'gold'], '330 Ω', '±5%', '313.5 Ω', '346.5 Ω', null],
    [['blue', 'grey', 'black', 'gold'], '68 Ω', '±5%', '64.6 Ω', '71.4 Ω', null],
    [['red', 'red', 'gold', 'gold'], '2.2 Ω', '±5%', '2.09 Ω', '2.31 Ω', null],
    [['red', 'red', 'silver', 'gold'], '0.22 Ω', '±5%', '0.209 Ω', '0.231 Ω', null],
    [['green', 'blue', 'pink', 'none'], '0.056 Ω', '±20%', '0.0448 Ω', '0.0672 Ω', null],
    [['brown', 'black', 'blue', 'none'], '10 MΩ', '±20%', '8 MΩ', '12 MΩ', null],
    [['white', 'white', 'violet', 'silver'], '990 MΩ', '±10%', '891 MΩ', '1,089 MΩ', null],
    [['brown', 'black', 'black', 'brown', 'brown'], '1 kΩ', '±1%', '0.99 kΩ', '1.01 kΩ', null],
    [['yellow', 'violet', 'black', 'brown', 'brown'], '4.7 kΩ', '±1%', '4.653 kΩ', '4.747 kΩ', null],
    [['red', 'red', 'black', 'black', 'red'], '220 Ω', '±2%', '215.6 Ω', '224.4 Ω', null],
    [['brown', 'black', 'black', 'red', 'green'], '10 kΩ', '±0.5%', '9.95 kΩ', '10.05 kΩ', null],
    [['orange', 'white', 'white', 'gold', 'blue'], '39.9 Ω', '±0.25%', '39.8 Ω', '40 Ω', null],
    [['brown', 'black', 'black', 'black', 'violet'], '100 Ω', '±0.1%', '99.9 Ω', '100.1 Ω', null],
    [['brown', 'black', 'black', 'black', 'grey'], '100 Ω', '±0.01%', '99.99 Ω', '100.01 Ω', null],
    [['brown', 'black', 'black', 'black', 'orange'], '100 Ω', '±0.05%', '99.95 Ω', '100.05 Ω', null],
    [['brown', 'black', 'black', 'black', 'yellow'], '100 Ω', '±0.02%', '99.98 Ω', '100.02 Ω', null],
    [['red', 'red', 'black', 'black', 'brown', 'brown'], '220 Ω', '±1%', '217.8 Ω', '222.2 Ω', 100],
    [['yellow', 'violet', 'black', 'brown', 'brown', 'red'], '4.7 kΩ', '±1%', '4.653 kΩ', '4.747 kΩ', 50],
    [['brown', 'black', 'black', 'red', 'brown', 'black'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 250],
    [['brown', 'black', 'black', 'red', 'brown', 'orange'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 15],
    [['brown', 'black', 'black', 'red', 'brown', 'yellow'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 25],
    [['brown', 'black', 'black', 'red', 'brown', 'green'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 20],
    [['brown', 'black', 'black', 'red', 'brown', 'blue'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 10],
    [['brown', 'black', 'black', 'red', 'brown', 'violet'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 5],
    [['brown', 'black', 'black', 'red', 'brown', 'grey'], '10 kΩ', '±1%', '9.9 kΩ', '10.1 kΩ', 1]
  ];
  ok('ค่าสีตัวต้านทาน: ' + RES.length + ' กรณีอ้างอิง IEC 60062 (4/5/6 แถบ) และวิธีทำไม่ลงท้ายด้วยจุด', () => {
    for (const [bands, v, tol, lo, hi, tcr] of RES) {
      const r = E.resistor(bands), id = bands.join('-');
      assert.deepStrictEqual([r.text, r.tolText, r.min, r.max, r.tcr], [v, tol, lo, hi, tcr], id);
      assert.ok(r.steps.some(s => s.endsWith('= ' + v)), id);
      for (const st of r.steps) assert.ok(!/\.$/.test(st), st);
    }
    for (const bad of [['black', 'black', 'red', 'gold'], ['brown', 'black', 'red'], ['gold', 'black', 'red', 'gold'], ['brown', 'black', 'white', 'gold', 'none'], ['brown', 'black', 'red', 'gold', 'pink', 'brown']])
      assert.throws(() => E.resistor(bad), e => /[ก-๙]/.test(e.message));
  });

  ok('หน้าแอร์กินไฟ: ตารางตรงกับเครื่องคำนวณ, ลิงก์หน้า BTU และค่าไฟ, FAQ ≥ 3 ตรง JSON-LD, sitemap, อ้างแหล่ง', () => {
    const h = read('แอร์กินไฟกี่วัตต์');
    for (const b of E.AC_SIZES) {
      const x = E.acPower(b, E.label5Seer('inverter', b), 8, 30, 4);
      const row = h.match(new RegExp('<tr data-ac-check="' + b + '">(.*?)</tr>'));
      assert.ok(row, 'แถว ' + b);
      const cells = [...row[1].matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]);
      // P2-ข: คอลัมน์ BTU · SEER อินเวอร์เตอร์ · วัตต์ · SEER ธรรมดา · (วัตต์ธรรมดาอยู่ใน data-ac-fixed) · หน่วย · ค่าไฟ
      assert.deepStrictEqual([cells[2], cells[4], cells[5]], [x.text.watt, Number(x.kwh).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), x.text.cost], 'แถว ' + b);
      const xf = E.acPower(b, E.label5Seer('fixed', b), 8, 30, 4), fx = h.match(new RegExp('<td data-ac-fixed="' + b + '">([^<]*)</td>'));
      assert.ok(fx && fx[1] === xf.text.watt, 'แอร์ธรรมดาแถว ' + b + ' ' + (fx && fx[1]) + ' ≠ ' + xf.text.watt);
    }
    for (const s of ['/คำนวณ-btu-แอร์/', '/คำนวณค่าไฟ/']) assert.ok(h.includes('href="' + s + '"'), s);
    assert.ok(h.includes('data-ac-tool') && h.includes('elec-ui.js') && h.includes('ฉลากเบอร์ 5') && h.includes('การไฟฟ้าฝ่ายผลิต'));
    faqCheck(h, 'แอร์กินไฟกี่วัตต์');
  });
  ok('หน้าค่าสีตัวต้านทาน: ตารางสีตรง IEC 60062, ลิงก์หน้ากฎของโอห์ม, FAQ ≥ 3 ตรง JSON-LD, sitemap', () => {
    const h = read('ค่าสีตัวต้านทาน');
    for (const c of E.COLORS) {
      const row = h.match(new RegExp('<tr><td><span class="swatch"[^>]*></span>' + c.th + '</td>(.*?)</tr>'));
      assert.ok(row, c.th);
      const cells = [...row[1].matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]);
      assert.strictEqual(cells[0], c.digit === undefined ? '–' : String(c.digit), c.th);
      assert.strictEqual(cells[2], c.tol === undefined ? '–' : '±' + c.tol + '%', c.th);
      assert.strictEqual(cells[3], c.tcr === undefined ? '–' : String(c.tcr), c.th);
    }
    assert.ok(h.includes('href="/กฎของโอห์ม/"') && h.includes('data-resistor-tool') && h.includes('IEC 60062'));
    faqCheck(h, 'ค่าสีตัวต้านทาน');
  });

  // ---------------- ขนาดสายไฟ ----------------
  // คอลัมน์: [ก1 2เส้น แกนเดียว, ก1 2เส้น หลายแกน, ก1 3เส้น แกนเดียว, ก1 3เส้น หลายแกน, ก2 2เส้น แกนเดียว, ก2 2เส้น หลายแกน, ก2 3เส้น แกนเดียว, ก2 3เส้น หลายแกน]
  const BCC_P159 = { 1: [10, 10, 9, 9, 12, 11, 10, 10], 1.5: [13, 12, 12, 11, 15, 14, 13, 13], 2.5: [17, 16, 16, 15, 21, 20, 18, 17], 4: [23, 22, 21, 20, 28, 26, 24, 23], 6: [30, 28, 27, 25, 36, 33, 31, 30], 10: [40, 37, 37, 34, 50, 45, 44, 40], 16: [53, 50, 49, 45, 66, 60, 59, 54] };
  // P4: Thai Yazaki คู่มือการติดตั้งระบบไฟฟ้าอย่างมืออาชีพ ภาคผนวก A หน้า 218 (อ่านจากภาพหน้า PDF 15 Dec 2026)
  const YAZAKI_P218 = { 1: [10, 10, 9, 9, 12, 11, 10, 10], 1.5: [13, 12, 12, 11, 15, 14, 13, 13], 2.5: [17, 16, 16, 15, 21, 20, 18, 17], 4: [23, 22, 21, 20, 28, 26, 24, 23], 6: [30, 28, 27, 25, 36, 33, 31, 30], 10: [40, 37, 37, 34, 50, 45, 44, 40], 16: [53, 50, 49, 45, 66, 60, 59, 54] };
  const RMUTL_SLIDE29 = { 1: [10, 10, 9, 9, 12, 11, 10, 10], 1.5: [13, 12, 12, 11, 15, 14, 13, 13], 2.5: [17, 16, 16, 15, 21, 20, 18, 17] };
  // [วัตต์, เฟส, โวลต์, PF, กลุ่ม, ชนิดสาย, กระแสที่แสดง, ขนาดสาย | null = เกินช่วง, เบรกเกอร์]
  const WIRE_CASES = [
    [3500, 1, 230, 1, 2, 'single', '15.22 A', 2.5, 16], [2000, 1, 230, 1, 2, 'single', '8.7 A', 1, 10],
    [700, 1, 230, 1, 2, 'single', '3.04 A', 1, 6], [100, 1, 230, 1, 2, 'single', '0.43 A', 1, 6],
    [5000, 1, 230, 1, 2, 'single', '21.74 A', 4, 25], [2300, 1, 230, 1, 2, 'single', '10 A', 1, 10],
    [2530, 1, 230, 1, 2, 'single', '11 A', 2.5, 16], [2760, 1, 230, 1, 2, 'single', '12 A', 2.5, 16],
    [3450, 1, 230, 1, 2, 'single', '15 A', 2.5, 16], [4600, 1, 230, 1, 2, 'single', '20 A', 2.5, 20],
    [4830, 1, 230, 1, 2, 'single', '21 A', 4, 25], [3500, 1, 230, 1, 1, 'single', '15.22 A', 2.5, 16],
    [3500, 1, 230, 1, 1, 'multi', '15.22 A', 2.5, 16], [3700, 1, 230, 1, 1, 'multi', '16.09 A', 4, 20],
    [2000, 1, 230, 1, 2, 'multi', '8.7 A', 1, 10], [2000, 1, 230, 1, 1, 'single', '8.7 A', 1, 10],
    [2100, 1, 230, 1, 1, 'multi', '9.13 A', 1, 10], [10000, 3, 400, 1, 2, 'single', '14.43 A', 2.5, 16],
    [10000, 3, 400, 1, 2, 'multi', '14.43 A', 2.5, 16], [10000, 3, 400, 1, 1, 'single', '14.43 A', 2.5, 16],
    [10000, 3, 400, 1, 1, 'multi', '14.43 A', 4, 16], [5000, 3, 400, 1, 2, 'single', '7.22 A', 1, 10],
    [1500, 1, 230, 0.8, 2, 'single', '8.15 A', 1, 10], [3000, 1, 230, 0.85, 2, 'single', '15.35 A', 2.5, 16],
    [3500, 1, 220, 1, 2, 'single', '15.91 A', 2.5, 16], [9000, 3, 400, 1, 2, 'single', '12.99 A', 2.5, 16],
    [7000, 1, 230, 1, 2, 'single', '30.43 A', 6, 32], [14000, 1, 230, 1, 2, 'single', '60.87 A', 16, 63], [30000, 3, 400, 1, 2, 'single', '43.3 A', 16, 50],
    [16000, 1, 230, 1, 2, 'single', '69.57 A', null], [9200, 1, 230, 1, 2, 'single', '40 A', 10, 40], [11000, 3, 400, 1, 1, 'multi', '15.88 A', 4, 16]
  ];
  ok('ขนาดสายไฟ: ตาราง 5-20 ในโค้ดตรงกับ Bangkok Cable หน้า 159 และ Thai Yazaki หน้า 218 ทุกช่อง (1–2.5 ตรง มทร.ล้านนา ด้วย)', () => {
    assert.deepStrictEqual(E.WIRE_5_20.map(r => r.size), Object.keys(YAZAKI_P218).map(Number).sort((a, b) => a - b));
    for (const r of E.WIRE_5_20) { assert.deepStrictEqual(r.amps, YAZAKI_P218[r.size], r.size); assert.deepStrictEqual(r.amps, BCC_P159[r.size], r.size); if (RMUTL_SLIDE29[r.size]) assert.deepStrictEqual(r.amps, RMUTL_SLIDE29[r.size], r.size); }
    assert.deepStrictEqual(E.WIRE_COLS.map(c => c.group + '-' + c.conductors + '-' + c.core), ['1-2-single', '1-2-multi', '1-3-single', '1-3-multi', '2-2-single', '2-2-multi', '2-3-single', '2-3-multi']);
  });
  ok('ขนาดสายไฟ: ' + WIRE_CASES.length + ' กรณีอ้างอิงคิดมือ (กระแส สาย เบรกเกอร์ I ≤ In ≤ Iz และกรณีเกินช่วง) วิธีทำไม่ลงท้ายด้วยจุด', () => {
    for (const [w, ph, v, pf, g, core, amps, size, br] of WIRE_CASES) {
      const r = E.wireSize({ watts: w, phase: ph, volts: v, pf: pf, group: g, core: core }), id = [w, ph, v, pf, g, core].join(' ');
      assert.strictEqual(r.ampsText, amps, id);
      if (size === null) { assert.ok(r.over, id); assert.ok(/ช่างไฟ/.test(r.message), id); continue; }
      assert.ok(!r.over, id); assert.strictEqual(r.size, size, id); assert.strictEqual(r.breaker, br, id);
      assert.ok(r.amps <= r.breaker && r.breaker <= r.iz, id);
      assert.ok(r.steps[r.steps.length - 1].endsWith('จึงใช้เบรกเกอร์ ' + br + ' A'), id);
      for (const st of r.steps) assert.ok(!/\.$/.test(st), st);
    }
  });
  ok('ขนาดสายไฟ: เกินช่วงแยกข้อความ 2 แบบ (สายพอแต่ไม่มีเบรกเกอร์คั่น / สายใหญ่สุดยังไม่พอ) และบอกขีดของวิธีเดินที่เลือก', () => {
    const nb = E.wireSize({ watts: 14720, phase: 1, volts: 230, pf: 1, group: 2, core: 'single' });
    assert.ok(nb.over && nb.noBreaker && /ไม่มีเบรกเกอร์/.test(nb.message) && !/เกินขนาดกระแส/.test(nb.message), nb.message);
    const ov = E.wireSize({ watts: 16000, phase: 1, volts: 230, pf: 1, group: 2, core: 'single' });
    assert.ok(ov.over && !ov.noBreaker && ov.message.includes('(66 A)') && ov.message.includes('16 ตร.มม.'), ov.message);
    const o3 = E.wireSize({ watts: 40000, phase: 3, volts: 400, pf: 1, group: 1, core: 'multi' });
    assert.ok(o3.over && o3.message.includes('(45 A)'), o3.message);
    for (const w of [null, undefined, '3500']) assert.throws(() => E.wireSize({ watts: w, phase: 1, volts: 230, pf: 1, group: 2, core: 'single' }), e => /[ก-๙]/.test(e.message));
  });
  ok('Tc: หน้ามวลโมเลกุลแสดง [98] ในผลและวิธีทำ และมีหมายเหตุบนหน้า ค่าเดียวกับตารางธาตุ', () => {
    const S = require('./sci-tools.js');
    const h = read('คำนวณมวลโมเลกุล'), pt = read('ตารางธาตุ');
    assert.ok(h.includes('Tc (เทคนีเชียม) ไม่มีมวลอะตอมมาตรฐาน') && h.includes('[98]'));
    assert.ok(pt.includes('<td>[98]</td>'));
    assert.strictEqual(S.molarMass('TcO2'), 98 + 2 * 15.999);
    const src = fs.readFileSync(path.join(__dirname, 'sci-tools.js'), 'utf8');
    assert.ok(src.includes("NO_STANDARD_WEIGHT[symbol] ? '[' + fmt(ATOMIC_WEIGHTS[symbol]) + ']'"));
  });
  ok('ขนาดสายไฟ: ค่าที่ใช้ไม่ได้ถูกปฏิเสธเป็นข้อความไทย (0 วัตต์, PF 1.2, ไม่ใช่ตัวเลข, 2 เฟส)', () => {
    const bad = [{ watts: 0, phase: 1, volts: 230, pf: 1, group: 2, core: 'single' }, { watts: 1000, phase: 1, volts: 230, pf: 1.2, group: 2, core: 'single' },
      { watts: E.num('4,7'), phase: 1, volts: 230, pf: 1, group: 2, core: 'single' }, { watts: 1000, phase: 2, volts: 230, pf: 1, group: 2, core: 'single' }];
    for (const o of bad) assert.throws(() => E.wireSize(o), e => /[ก-๙]/.test(e.message));
  });
  ok('หน้าขนาดสายไฟ: ตารางบนหน้าตรงโค้ด, อ้าง 2 แหล่ง, บอกให้ช่างไฟตรวจหน้างาน, FAQ ตรง JSON-LD, sitemap', () => {
    const h = read('ขนาดสายไฟ');
    for (const r of E.WIRE_5_20) {
      const m = h.match(new RegExp('<tr data-wire-check="' + String(r.size).replace('.', '\\.') + '">(.*?)</tr>'));
      assert.ok(m, r.size);
      assert.deepStrictEqual([...m[1].matchAll(/<td>([^<]*)<\/td>/g)].slice(1).map(x => Number(x[1])), r.amps, r.size);
    }
    assert.ok(h.includes('Bangkok Cable') && h.includes('ราชมงคลล้านนา') && h.includes('web.archive.org/web/20240717152448/'), 'อ้างแหล่ง');
    assert.ok(h.includes('ให้ช่างไฟตรวจหน้างาน'), 'ช่างไฟตรวจหน้างาน');
    assert.ok(h.includes('data-wire-tool') && h.includes('elec-tools.js') && h.includes('elec-ui.js'));
    faqCheck(h, 'ขนาดสายไฟ');
  });

  function faqCheck(h, slug) {
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const all = ld.flatMap(x => x['@graph'] || [x]);
    const faq = all.find(x => x['@type'] === 'FAQPage');
    assert.ok(faq && faq.mainEntity.length >= 3, slug + ' FAQ JSON-LD');
    for (const q of faq.mainEntity) assert.ok(h.includes(q.name), slug + ' คำถามบนหน้า: ' + q.name);
    const sm = fs.readFileSync(path.join(live, 'sitemap.xml'), 'utf8');
    assert.ok(sm.includes(encodeURI('/' + slug + '/')) || sm.includes('/' + slug + '/'), slug + ' sitemap');
  }
  ok('ตาราง 5-22 (ลูกถ้วย) บนหน้าขนาดสายไฟตรงค่าที่อ่านจากภาพหน้า Yazaki 218 / Bangkok Cable 162 ทุกช่อง และมีลิงก์ทั้ง 2 แหล่ง', () => {
    const want = '4:30:37 6:39:48 10:56:67 16:78:92 25:113:127 35:141:157 50:171:191 70:221:244 95:271:297 120:315:345 150:365:397 185:418:453 240:495:535 300:573:617 400:692:741';
    const html = fs.readFileSync(fileFor(live, 'ขนาดสายไฟ'), 'utf8');
    const got = [...html.matchAll(/data-wire522-check="(\d+)"><td>\d+<\/td><td>(\d+)<\/td><td>(\d+)<\/td>/g)].map(m => m.slice(1).join(':')).join(' ');
    assert.strictEqual(got, want);
    assert.ok(/bangkokcable\.com[^"]*"[^>]*>[^<]*<\/a> หน้า 162/.test(html) && /Yazaki_Electrical_Installation_Book[^"]*"[^>]*>[^<]*<\/a> หน้า 218/.test(html), 'ลิงก์แหล่ง');
    assert.ok(/ตารางนี้ไม่ได้ใช้ในเครื่องคำนวณด้านบน[^<]*ให้ช่างไฟตรวจหน้างาน/.test(html));
  });
};
