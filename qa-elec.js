// ตัวตรวจหน้าเครื่องมือไฟฟ้า (14 Dec 2026): แอร์กินไฟกี่วัตต์ + ค่าสีตัวต้านทาน
// ค่าอ้างอิงเขียนมือจากแหล่งต้นฉบับ ไม่ได้คำนวณด้วย elec-tools.js
//  - SEER ขั้นต่ำฉลากเบอร์ 5: กฟผ. labelno5.egat.co.th 02_brief_ac.pdf (เริ่ม 1 ม.ค. 2567)
//  - รหัสสีตัวต้านทาน: IEC 60062:2016
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const E = require('./elec-tools.js');
  const read = s => fs.readFileSync(fileFor(live, s), 'utf8');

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
      assert.deepStrictEqual(cells.slice(2), [x.text.watt, Number(x.kwh).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), x.text.cost], 'แถว ' + b);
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

  function faqCheck(h, slug) {
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const all = ld.flatMap(x => x['@graph'] || [x]);
    const faq = all.find(x => x['@type'] === 'FAQPage');
    assert.ok(faq && faq.mainEntity.length >= 3, slug + ' FAQ JSON-LD');
    for (const q of faq.mainEntity) assert.ok(h.includes(q.name), slug + ' คำถามบนหน้า: ' + q.name);
    const sm = fs.readFileSync(path.join(live, 'sitemap.xml'), 'utf8');
    assert.ok(sm.includes(encodeURI('/' + slug + '/')) || sm.includes('/' + slug + '/'), slug + ' sitemap');
  }
};
