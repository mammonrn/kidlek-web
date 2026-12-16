// ตัวตรวจหน้าชุดที่ 3 (14 Dec 2026): ตารางธาตุ · ตรีโกณมิติ · ตัวเก็บประจุ · วงจรอนุกรม-ขนาน
// ค่าคาดหวังทุกตัวเป็นตัวเลขคงที่ที่คิดแยกด้วย Python (math) หรือจากตำรา (tests/set3-expected.js) ไม่ได้เรียก set3-tools.js มาสร้างค่า
//  - ตัวอย่างเช่น สามเหลี่ยม 3-4-5, SSA a=5 b=7 A=40° ได้ 2 คำตอบ, 104 = 100,000 pF, 1 kΩ ขนาน 220 Ω = 180.328 Ω
//  - หมู่/คาบของธาตุ: ตำราเรียน (คาบ 2, 8, 8, 18, 18, 32, 32; แลนทาไนด์/แอกทิไนด์แถวแยกนับหมู่ 3)
//  - รหัสตัวเก็บประจุ: หลักที่ 3 = 0-7 เป็น 10ⁿ, 8 = ×0.01, 9 = ×0.1 · ตัวอักษร B C D F G J K M Z (IEC 60062:2016+A1:2019)
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const T = require('./set3-tools.js'), S = require('./sci-tools.js');
  const { RT, GEN, TRIG, CAP, CB, CIR } = require('./tests/set3-expected.js');
  const read = s => fs.readFileSync(fileFor(live, s), 'utf8');
  const close = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b)), m + ': ' + a + ' != ' + b);
  const noDot = (steps, id) => { for (const st of steps) assert.ok(!/[.]$/.test(st), id + ' | ' + st); };
  const thai = s => /[ก-๙]/.test(String(s));

  // ---------------- ตารางธาตุ ----------------
  const SYMS = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
  // [Z, สัญลักษณ์, หมู่, คาบ, แถวแยก, มวลอะตอมที่แสดง]
  const EL = [[1, 'H', 1, 1, null, '1.008'], [2, 'He', 18, 1, null, '4.0026'], [3, 'Li', 1, 2, null, '6.94'], [6, 'C', 14, 2, null, '12.011'], [8, 'O', 16, 2, null, '15.999'],
    [10, 'Ne', 18, 2, null, '20.18'], [11, 'Na', 1, 3, null, '22.99'], [13, 'Al', 13, 3, null, '26.982'], [17, 'Cl', 17, 3, null, '35.45'], [19, 'K', 1, 4, null, '39.098'],
    [20, 'Ca', 2, 4, null, '40.078'], [21, 'Sc', 3, 4, null, '44.956'], [26, 'Fe', 8, 4, null, '55.845'], [29, 'Cu', 11, 4, null, '63.546'], [30, 'Zn', 12, 4, null, '65.38'],
    [31, 'Ga', 13, 4, null, '69.723'], [35, 'Br', 17, 4, null, '79.904'], [36, 'Kr', 18, 4, null, '83.798'], [47, 'Ag', 11, 5, null, '107.87'], [53, 'I', 17, 5, null, '126.9'],
    [54, 'Xe', 18, 5, null, '131.29'], [55, 'Cs', 1, 6, null, '132.91'], [56, 'Ba', 2, 6, null, '137.33'], [57, 'La', 3, 6, 'lanthanide', '138.91'], [58, 'Ce', 3, 6, 'lanthanide', '140.12'],
    [71, 'Lu', 3, 6, 'lanthanide', '174.97'], [72, 'Hf', 4, 6, null, '178.49'], [79, 'Au', 11, 6, null, '196.97'], [80, 'Hg', 12, 6, null, '200.59'], [86, 'Rn', 18, 6, null, '222'],
    [87, 'Fr', 1, 7, null, '223'], [89, 'Ac', 3, 7, 'actinide', '227'], [92, 'U', 3, 7, 'actinide', '238.03'], [103, 'Lr', 3, 7, 'actinide', '266'], [104, 'Rf', 4, 7, null, '267'], [118, 'Og', 18, 7, null, '294']];
  ok('ตารางธาตุ: ' + EL.length + ' ธาตุอ้างอิง (เลขอะตอม หมู่ คาบ มวล) และสัญลักษณ์ครบ 118 ตัวเรียงตามเลขอะตอมตรง sci-tools.js', () => {
    assert.strictEqual(SYMS.length, 118);
    assert.deepStrictEqual(T.ELEMENTS.map(e => e[0]), SYMS);
    assert.deepStrictEqual(Object.keys(S.ATOMIC_WEIGHTS), SYMS);
    for (const [z, sym, g, p, ser, w] of EL) {
      const e = T.element(z), id = sym;
      assert.deepStrictEqual([e.symbol, e.group, e.period, e.series, e.weightText], [sym, g, p, ser, w], id);
      assert.strictEqual(e.weight, S.ATOMIC_WEIGHTS[sym], id);
      assert.ok(e.steps[e.steps.length - 1].endsWith('คาบ ' + p + ' หมู่ ' + g), id);
      assert.ok(e.steps.some(s => s.includes(w + ' g/mol')), id);
      noDot(e.steps, id);
    }
    for (let z = 1; z <= 118; z++) { const e = T.element(z); assert.strictEqual(e.weight, S.ATOMIC_WEIGHTS[SYMS[z - 1]]); assert.ok(thai(e.th) && /^[A-Z][a-z]+$/.test(e.en), z); }
    assert.strictEqual(new Set(T.ELEMENTS.map(e => e[1])).size, 118); assert.strictEqual(new Set(T.ELEMENTS.map(e => e[2])).size, 118);
    const th = { 1: 'ไฮโดรเจน', 6: 'คาร์บอน', 8: 'ออกซิเจน', 26: 'เหล็ก', 29: 'ทองแดง', 35: 'โบรมีน', 79: 'ทองคำ', 92: 'ยูเรเนียม' };
    for (const z in th) assert.strictEqual(T.element(z).th, th[z]);
  });
  ok('ตารางธาตุ: จำนวนธาตุต่อคาบ 2/8/8/18/18/32/32 จำนวนต่อหมู่ ตำแหน่งช่องไม่ซ้ำ และค้นหาด้วยเลข สัญลักษณ์ ชื่อ', () => {
    const per = [0, 0, 0, 0, 0, 0, 0, 0], grp = {};
    for (let z = 1; z <= 118; z++) { const e = T.element(z); per[e.period]++; grp[e.group] = (grp[e.group] || 0) + 1; }
    assert.deepStrictEqual(per.slice(1), [2, 8, 8, 18, 18, 32, 32]);
    assert.deepStrictEqual([grp[1], grp[2], grp[3], grp[4], grp[12], grp[13], grp[17], grp[18]], [7, 6, 32, 4, 4, 6, 6, 7]);
    const cells = T.layout(), seen = new Set();
    assert.strictEqual(cells.length, 118);
    for (const c of cells) { const k = c.row + ',' + c.col; assert.ok(!seen.has(k), k); seen.add(k); assert.ok(c.col >= 1 && c.col <= 18 && c.row >= 1 && c.row <= 9, k); }
    assert.deepStrictEqual(cells.filter(c => c.f).map(c => c.z).filter((z, i) => i === 0 || i === 14 || i === 15 || i === 29), [57, 71, 89, 103]);
    for (const [q, z] of [['26', 26], ['Fe', 26], ['fe', 26], ['เหล็ก', 26], ['Iron', 26], ['iron', 26], ['118', 118], ['Og', 118], ['0', null], ['119', null], ['xx', null], ['', null], ['ทอง', 79], ['ทองแดง', 29]]) assert.strictEqual(T.findElement(q), z, q);
    for (const bad of [0, 119, 1.5, 'x']) assert.throws(() => T.element(bad), e => thai(e.message));
  });
  ok('ตารางธาตุ: ทุกธาตุ หมู่/คาบ ตรงตำแหน่งช่องในตาราง, ชื่อหมู่ A/B ตามหนังสือเรียนไทย, หมวดตรงไฟล์ PubChem, ข้อความตำแหน่ง', () => {
    // ชื่อหมู่ A/B (ระบบ U.S. ที่หนังสือเรียนไทยใช้) พิมพ์เองจากตารางในเอกสาร มรภ.บุรีรัมย์ บทที่ 2 ตารางธาตุ
    const AB = { 1: 'IA', 2: 'IIA', 3: 'IIIB', 4: 'IVB', 5: 'VB', 6: 'VIB', 7: 'VIIB', 8: 'VIIIB', 9: 'VIIIB', 10: 'VIIIB', 11: 'IB', 12: 'IIB', 13: 'IIIA', 14: 'IVA', 15: 'VA', 16: 'VIA', 17: 'VIIA', 18: 'VIIIA' };
    const pc = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'pubchem-elements.json'), 'utf8'));
    const ci = pc.columns.indexOf('GroupBlock'), si = pc.columns.indexOf('Symbol');
    assert.strictEqual(pc.rows.length, 118);
    const byZ = new Map(T.layout().map(c => [c.z, c]));
    for (let z = 1; z <= 118; z++) {
      const e = T.element(z), c = byZ.get(z), id = e.symbol;
      assert.strictEqual(pc.rows[z - 1][si], e.symbol, id);
      if (c.f) {
        assert.ok(e.series && e.group === 3 && c.row === (e.period === 6 ? 8 : 9) && c.col === e.pos - 2, id);
        assert.strictEqual(e.position, 'หมู่ 3 (IIIB) แถว' + (e.series === 'lanthanide' ? 'แลนทาไนด์' : 'แอกทิไนด์') + 'ใต้ตาราง ช่องที่ ' + c.col + ' · คาบ ' + e.period + ' แถวที่ ' + e.period, id);
      } else {
        assert.ok(!e.series && c.row === e.period && c.col === e.group, id + ' ' + c.row + ',' + c.col);
        assert.strictEqual(e.position, 'หมู่ ' + e.group + ' (' + AB[e.group] + ') คอลัมน์ที่ ' + c.col + ' · คาบ ' + e.period + ' แถวที่ ' + c.row, id);
      }
      assert.strictEqual(e.groupAB, AB[e.group], id);
      assert.strictEqual(T.CATEGORIES[e.category].en, pc.rows[z - 1][ci], id);
      assert.ok(thai(e.categoryTh), id);
    }
    const spot = { 26: 'หมู่ 8 (VIIIB) คอลัมน์ที่ 8 · คาบ 4 แถวที่ 4', 27: 'หมู่ 9 (VIIIB) คอลัมน์ที่ 9 · คาบ 4 แถวที่ 4', 29: 'หมู่ 11 (IB) คอลัมน์ที่ 11 · คาบ 4 แถวที่ 4',
      30: 'หมู่ 12 (IIB) คอลัมน์ที่ 12 · คาบ 4 แถวที่ 4', 13: 'หมู่ 13 (IIIA) คอลัมน์ที่ 13 · คาบ 3 แถวที่ 3', 10: 'หมู่ 18 (VIIIA) คอลัมน์ที่ 18 · คาบ 2 แถวที่ 2', 1: 'หมู่ 1 (IA) คอลัมน์ที่ 1 · คาบ 1 แถวที่ 1' };
    for (const z in spot) assert.strictEqual(T.element(z).position, spot[z], z);
    assert.deepStrictEqual([1, 6, 17, 18, 26, 57, 92, 50].map(z => T.element(z).categoryTh), ['อโลหะ', 'อโลหะ', 'แฮโลเจน', 'แก๊สมีสกุล', 'โลหะแทรนซิชัน', 'แลนทาไนด์', 'แอกทิไนด์', 'โลหะหลังแทรนซิชัน']);
    assert.deepStrictEqual(T.CATEGORY_ORDER.slice().sort(), Object.keys(T.CATEGORIES).sort());
    assert.ok(pc.url.startsWith('https://pubchem.ncbi.nlm.nih.gov/') && /^\d{4}-\d{2}-\d{2}$/.test(pc.retrieved));
    const ui = fs.readFileSync(path.join(__dirname, 'set3-ui.js'), 'utf8'), src = fs.readFileSync(path.join(__dirname, 'set3-tools.js'), 'utf8');
    assert.ok(ui.includes('pt-legend') && ui.includes('T.GROUP_AB[g]') && ui.includes('pt-phead') && ui.includes('r.position') && ui.includes('r.categoryTh'));
    assert.ok(src.includes('blog.bru.ac.th') && src.includes('สถาบันส่งเสริมการสอนวิทยาศาสตร์และเทคโนโลยี'));
  });
  ok('ตารางธาตุรอบ 2: ค่ารายธาตุทั้ง 118 ตัวตรงไฟล์ PubChem, ช่องว่าง = ไม่มีข้อมูล, การจัดอิเล็กตรอนและเวเลนซ์ตามค่าที่คิดเอง, หน้าโหลด pt-data.js และมี FAQ ใหม่', () => {
    const pc = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'pubchem-elements.json'), 'utf8'));
    const col = k => pc.columns.indexOf(k), raw = (z, k) => pc.rows[z - 1][col(k)];
    const ST = { Solid: 'ของแข็ง', Liquid: 'ของเหลว', Gas: 'แก๊ส', 'Expected to be a Solid': 'คาดว่าเป็นของแข็ง', 'Expected to be a Gas': 'คาดว่าเป็นแก๊ส' };
    let empties = 0;
    for (let z = 1; z <= 118; z++) {
      const d = T.details(z, T.pubchemRow(pc, z)), v = Object.fromEntries(d.items.map(i => [i.key, i.value])), id = T.ELEMENTS[z - 1][0];
      assert.strictEqual(d.shells.reduce((a, b) => a + b, 0), z, id);
      assert.strictEqual(d.valence, d.shells[d.shells.length - 1], id);
      assert.strictEqual(d.shells.length, T.element(z).period, id + ' จำนวนระดับพลังงานต้องเท่าคาบ');
      assert.strictEqual(v.shell, d.shells.join(', '), id);
      const exp = (r, f) => r === '' ? 'ไม่มีข้อมูล' : f(r);
      if (raw(z, 'Electronegativity') === '' || raw(z, 'AtomicRadius') === '') empties++;
      assert.strictEqual(v.ox, raw(z, 'OxidationStates') || 'ไม่มีข้อมูล', id);
      assert.strictEqual(v.en, exp(raw(z, 'Electronegativity'), r => String(Number(r))), id);
      assert.strictEqual(v.ie, exp(raw(z, 'IonizationEnergy'), r => Number(r) + ' eV (' + Math.round(Number(r) * 96.485 * 10) / 10 + ' kJ/mol)'), id);
      assert.strictEqual(v.radius, exp(raw(z, 'AtomicRadius'), r => Number(r) + ' pm'), id);
      assert.strictEqual(v.mp, exp(raw(z, 'MeltingPoint'), r => Number(r) + ' K (' + Math.round((Number(r) - 273.15) * 100) / 100 + ' °C)'), id);
      assert.strictEqual(v.bp, exp(raw(z, 'BoilingPoint'), r => Number(r) + ' K (' + Math.round((Number(r) - 273.15) * 100) / 100 + ' °C)'), id);
      assert.strictEqual(v.density, exp(raw(z, 'Density'), r => Number(r) + ' g/cm³'), id);
      assert.strictEqual(v.state, ST[raw(z, 'StandardState')], id);
      assert.strictEqual(d.estimated, /\((calculated|predicted)\)/.test(raw(z, 'ElectronConfiguration')), id);
      for (const it of d.items) { assert.ok(it.value && thai(it.label) && thai(it.note), id + ' ' + it.key); noDot([it.note], id); }
    }
    assert.ok(empties > 10, 'มีธาตุที่ไม่มีข้อมูลจริง ' + empties);
    // ค่าอ้างอิงที่คิดมือจากการจัดอิเล็กตรอนในตำรา
    const g = { 1: [[1], 1], 2: [[2], 2], 11: [[2, 8, 1], 1], 17: [[2, 8, 7], 7], 20: [[2, 8, 8, 2], 2], 24: [[2, 8, 13, 1], 1], 26: [[2, 8, 14, 2], 2], 29: [[2, 8, 18, 1], 1], 35: [[2, 8, 18, 7], 7], 54: [[2, 8, 18, 18, 8], 8], 82: [[2, 8, 18, 32, 18, 4], 4], 46: [[2, 8, 18, 18, 0], 0] };
    for (const z in g) { const d = T.details(z, T.pubchemRow(pc, z)); assert.deepStrictEqual([d.shells, d.valence], g[z], z); }
    const fe = Object.fromEntries(T.details(26, T.pubchemRow(pc, 26)).items.map(i => [i.key, i.value]));
    assert.deepStrictEqual([fe.ox, fe.en, fe.ie, fe.radius, fe.mp, fe.density, fe.state, fe.orbital], ['+3, +2', '1.83', '7.902 eV (762.4 kJ/mol)', '194 pm', '1811 K (1537.85 °C)', '7.874 g/cm³', 'ของแข็ง', '[Ar]4s² 3d⁶']);
    assert.strictEqual(T.fullConfig('[Ar]4s2 3d6'), '1s2 2s2 2p6 3s2 3p6 3d6 4s2');
    assert.strictEqual(Object.fromEntries(T.details(2, T.pubchemRow(pc, 2)).items.map(i => [i.key, i.value])).en, 'ไม่มีข้อมูล');
    assert.throws(() => T.details(5, T.pubchemRow(pc, 6)), e => thai(e.message));
    const h = read('ตารางธาตุ');
    assert.ok(h.indexOf('set3-tools.js?v=') < h.indexOf('pt-data.js?v=') && h.indexOf('pt-data.js?v=') < h.indexOf('set3-ui.js?v='));
    const asset = fs.readFileSync(path.join(__dirname, 'dist-live', 'assets', 'pt-data.js'), 'utf8');
    assert.deepStrictEqual(JSON.parse(asset.slice(asset.indexOf('window.PtData=') + 14, asset.lastIndexOf(';'))), pc);
    for (const q of ['การจัดเรียงอิเล็กตรอนคืออะไร', 'เวเลนซ์อิเล็กตรอนคืออะไร', 'เลขออกซิเดชันคืออะไร', 'ไอโซโทปคืออะไร']) assert.ok(h.includes('"name":"' + q + '"'), q);
    const ui = fs.readFileSync(path.join(__dirname, 'set3-ui.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, 'site.css'), 'utf8');
    assert.ok(['data-pt-mode', "'state'", "'en'", 'window.print()', 'T.details('].every(k => ui.includes(k)));
    assert.ok(css.includes('@media print') && css.includes('size:A4 landscape'));
  });
  ok('หน้าตารางธาตุ: ตารางอ้างอิงตรงเครื่องคำนวณ, โหลด sci-tools.js ก่อน set3-tools.js, FAQ ≥ 5 ตรง JSON-LD, ลิงก์หน้ามวลโมเลกุล, ?f= ใน sci-ui.js', () => {
    const h = read('ตารางธาตุ');
    const rows = [...h.matchAll(/<tr data-pt-check="(\d+)">(.*?)<\/tr>/g)];
    assert.ok(rows.length >= 30, 'rows ' + rows.length);
    for (const [, z, body] of rows) {
      const cells = [...body.matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]), e = T.element(Number(z));
      assert.deepStrictEqual(cells, [z, e.symbol, e.th, e.en, e.weightText, e.group + (e.series ? ' (แถวแยก)' : ''), String(e.period)], z);
    }
    let checked = 0;
    for (const [z, sym, g, p, ser, w] of EL) {
      const r = rows.find(x => x[1] === String(z)); if (!r) continue; checked++;
      assert.ok(r[2].includes('<td>' + sym + '</td>') && r[2].includes('<td>' + w + '</td>') && r[2].includes('<td>' + p + '</td>') && r[2].includes('<td>' + g + (ser ? ' (แถวแยก)' : '') + '</td>'), sym);
    }
    assert.ok(checked >= 20, 'ตรวจกับค่าคงที่ ' + checked);
    assert.ok(h.includes('data-pt-tool') && h.includes('data-elec-tool') && !h.includes('data-tool-form'));
    assert.ok(h.indexOf('sci-tools.js?v=') > 0 && h.indexOf('sci-tools.js?v=') < h.indexOf('set3-tools.js?v=') && h.indexOf('set3-tools.js?v=') < h.indexOf('set3-ui.js?v='));
    assert.ok(read('คำนวณมวลโมเลกุล').includes('href="/ตารางธาตุ/"'));
    const ui = fs.readFileSync(path.join(__dirname, 'set3-ui.js'), 'utf8'), sci = fs.readFileSync(path.join(__dirname, 'sci-ui.js'), 'utf8');
    assert.ok(ui.includes("encodeURIComponent('คำนวณมวลโมเลกุล') + '/?f=' + encodeURIComponent(r.symbol)"));
    assert.ok(sci.includes("get('f')"));
    faqCheck(h, 'ตารางธาตุ');
  });

  // ---------------- ตรีโกณมิติ ----------------
  ok('สามเหลี่ยมมุมฉาก: ' + RT.length + ' กรณีอ้างอิง (a b c A B) วิธีทำลงท้ายตรงกับผลและไม่ลงท้ายด้วยจุด', () => {
    for (const [g, [a, b, c, A, B]] of RT) {
      const r = T.rightTriangle(g), id = JSON.stringify(g);
      for (const [k, v] of Object.entries({ a, b, c, A, B })) close(r[k], v, id + ' ' + k);
      assert.ok(r.steps[r.steps.length - 1].endsWith(r.summary) && r.summary.startsWith('ได้ a = '), id);
      assert.ok(r.summary.includes('A = ' + r.text.A) && r.summary.includes('c = ' + r.text.c), id);
      noDot(r.steps, id);
    }
    assert.strictEqual(T.rightTriangle({ a: 3, b: 4 }).summary, 'ได้ a = 3, b = 4, c = 5, A = 36.8699°, B = 53.1301°');
    for (const bad of [{ a: 3 }, { A: 30, B: 60 }, { a: 5, c: 3 }, { b: 5, c: 5 }, { a: -1, b: 2 }, { a: 3, A: 90 }, { a: 3, A: 0 }, { a: 3, b: NaN }, {}])
      assert.throws(() => T.rightTriangle(bad), e => thai(e.message), JSON.stringify(bad));
  });
  // Poom 16 ธ.ค. 2026: บน Pixel กรอก a=3 b=4 c=5 A=5 B=50 แล้วขึ้น "กรอกค่าที่รู้ให้ครบ 2 ค่า" ในกล่องเขียว
  ok('สามเหลี่ยมมุมฉาก กรอกเกิน/ขัดกัน/น้อยไป/เป็นไปไม่ได้: ข้อความแยกชนิดและบอกค่าที่ขัด', () => {
    const kind = (g, k, re) => assert.throws(() => T.rightTriangle(g), e => e.kind === k && thai(e.message) && (!re || re.test(e.message)), JSON.stringify(g) + ' ' + k);
    kind({ a: 3, b: 4, c: 5, A: 5, B: 50 }, 'conflict', /จากด้าน a = 3 และด้าน b = 4 ได้มุม A = 36\.87° แต่กรอกไว้ 5° · ได้มุม B = 53\.13° แต่กรอกไว้ 50°/);
    kind({ a: 3, b: 4, c: 6 }, 'conflict', /ได้ด้าน c = 5 แต่กรอกไว้ 6/);
    kind({ a: 3, A: 30, B: 50 }, 'conflict', /ได้มุม B = 60° แต่กรอกไว้ 50°/);
    kind({ a: 3 }, 'missing', /อย่างน้อย 2 ค่า/);
    kind({ A: 30, B: 60 }, 'missing', /ด้านอย่างน้อย 1 ด้าน/);
    kind({ a: 5, c: 3 }, 'impossible', /c .*ต้องยาวที่สุด/);
    kind({ a: 5, b: 1, c: 3 }, 'impossible', /c .*ต้องยาวที่สุด/);
    kind({ a: 3, A: 95 }, 'impossible');
    for (const g of [{ a: 3, b: 4, c: 5 }, { a: 3, b: 4, c: 5, A: 36.87, B: 53.13 }, { c: 10, A: 30, a: 5 }, { a: 3, b: 4, c: 5.01 }]) {
      const r = T.rightTriangle(g), id = JSON.stringify(g);
      close(r.c, g.c === 10 ? 10 : 5, id); close(r.A, g.c === 10 ? 30 : 36.8698976, id);
      assert.ok(r.steps.some(s => s.startsWith('ตรวจค่าที่กรอกเกิน')), id);
      assert.ok(r.steps[r.steps.length - 1].endsWith(r.summary), id);
    }
    const ui = fs.readFileSync(path.join(__dirname, 'set3-ui.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, 'site.css'), 'utf8');
    assert.ok(ui.includes('data-clear>ล้างค่า</button>'), 'ปุ่มล้างค่า');
    assert.ok(/\.result:has\(\.calc-error\),\.result:has\(\.sci-error\)\{background:#fdecea/.test(css), 'กล่องข้อผิดพลาดสีแดง ไม่ใช่สีเขียวเดียวกับผลสำเร็จ');
  });
  ok('สามเหลี่ยมทั่วไป SSS SAS ASA AAS SSA: ' + GEN.length + ' กรณีอ้างอิง (0/1/2 คำตอบ) วิธีทำลงท้ายตรงกับผล', () => {
    const counts = {};
    for (const [mode, v, sols] of GEN) {
      const r = T.triangle(mode, v), id = mode + JSON.stringify(v);
      assert.strictEqual(r.count, sols.length, id); counts[r.count] = (counts[r.count] || 0) + 1;
      assert.strictEqual(r.solutions.length, sols.length, id);
      if (!sols.length) { assert.ok(thai(r.message) && r.steps.length >= 2, id); noDot(r.steps, id); continue; }
      sols.forEach((e, i) => {
        const s = r.solutions[i];
        ['a', 'b', 'c', 'A', 'B', 'C'].forEach((k, j) => close(s[k], e[j], id + ' #' + i + ' ' + k));
        assert.ok(s.steps[s.steps.length - 1].endsWith(s.summary), id);
        assert.strictEqual(s.summary, 'ได้ a = ' + s.text.a + ', b = ' + s.text.b + ', c = ' + s.text.c + ', A = ' + s.text.A + ', B = ' + s.text.B + ', C = ' + s.text.C, id);
        noDot(s.steps, id);
      });
    }
    assert.ok(counts[0] >= 2 && counts[1] >= 10 && counts[2] >= 2, JSON.stringify(counts));
    assert.strictEqual(T.triangle('SSA', { a: 5, b: 7, A: 40 }).solutions[0].summary, 'ได้ a = 5, b = 7, c = 7.54277, A = 40°, B = 64.1453°, C = 75.8547°');
    assert.strictEqual(T.triangle('SSS', { a: 3, b: 4, c: 5 }).solutions[0].summary, 'ได้ a = 3, b = 4, c = 5, A = 36.8699°, B = 53.1301°, C = 90°');
    for (const [m, bad] of [['SSS', { a: 1, b: 2, c: 3 }], ['SSS', { a: 1, b: 2, c: 10 }], ['SSS', { a: 0, b: 2, c: 2 }], ['SAS', { a: 3, b: 4, C: 180 }], ['SAS', { a: 3, b: 4, C: 0 }], ['ASA', { A: 100, B: 80, c: 5 }], ['AAS', { A: 90, B: 100, a: 5 }], ['ASA', { A: 30, B: 60, c: -2 }], ['SSA', { a: 5, b: 7, A: 180 }], ['XXX', {}]])
      assert.throws(() => T.triangle(m, bad), e => thai(e.message), m + JSON.stringify(bad));
  });
  ok('sin cos tan: ' + TRIG.length + ' มุมอ้างอิง (องศา) tan 90 และ 270 ไม่นิยาม ค่าแม่นตรงและเครื่องหมาย −', () => {
    for (const [x, s, c, t] of TRIG) {
      const r = T.trigValues(String(x), 'deg'), id = x + '°';
      close(r.sin.value, s, id + ' sin'); close(r.cos.value, c, id + ' cos');
      if (t === null) assert.ok(r.tan.undefinedTan && r.tan.text === 'ไม่นิยาม' && r.summary.endsWith('tan = ไม่นิยาม'), id); else { close(r.tan.value, t, id + ' tan'); assert.ok(!r.tan.undefinedTan, id); }
      assert.ok(r.steps[r.steps.length - 1].endsWith(r.summary), id);
      assert.strictEqual(r.summary, 'ได้ sin = ' + r.sin.text + ', cos = ' + r.cos.text + ', tan = ' + r.tan.text, id);
      noDot(r.steps, id);
      assert.ok(!/-\d/.test(r.summary), id + ' ใช้ − ไม่ใช่ -');
    }
    const txt = (x, k) => T.trigValues(String(x), 'deg')[k].text;
    assert.deepStrictEqual([txt(30, 'sin'), txt(45, 'sin'), txt(60, 'cos'), txt(0, 'tan'), txt(45, 'tan'), txt(150, 'cos'), txt(150, 'tan'), txt(180, 'sin'), txt(180, 'cos'), txt(210, 'sin'), txt(300, 'tan'), txt(90, 'tan'), txt(270, 'tan'), txt(20, 'sin')],
      ['1/2 = 0.5', '√2/2 ≈ 0.707107', '1/2 = 0.5', '0', '1', '−√3/2 ≈ −0.866025', '−√3/3 ≈ −0.57735', '0', '−1', '−1/2 = −0.5', '−√3 ≈ −1.73205', 'ไม่นิยาม', 'ไม่นิยาม', '0.34202']);
    assert.strictEqual(T.trigValues('750', 'deg').sin.text, '1/2 = 0.5');
    assert.strictEqual(T.trigValues('-30', 'deg').cos.text, '√3/2 ≈ 0.866025');
  });
  ok('sin cos tan หน่วยเรเดียน (ตัวเลข และรูป π เช่น pi/6, 2pi/3) แปลงเป็นองศาถูกและ tan(π/2) ไม่นิยาม', () => {
    const R = [['pi/6', 30], ['π', 180], ['2pi/3', 120], ['-pi/4', -45], ['pi/2', 90], ['0.5pi', 90], ['3pi/2', 270], ['1', 57.29577951308232], ['3.141592653589793', 180], ['0', 0], ['2pi', 360]];
    for (const [x, dg] of R) close(T.parseAngle(x, 'rad').deg, dg, x);
    assert.strictEqual(T.trigValues('pi/6', 'rad').sin.text, '1/2 = 0.5');
    assert.deepStrictEqual([T.trigValues('pi/6', 'rad').radText, T.trigValues('150', 'deg').radText, T.trigValues('-45', 'deg').radText, T.trigValues('180', 'deg').radText, T.trigValues('0', 'deg').radText], ['π/6', '5π/6', '−π/4', 'π', '0']);
    for (const x of ['pi/2', '1.5707963267948966', '3pi/2']) assert.ok(T.trigValues(x, 'rad').tan.undefinedTan, x);
    close(T.trigValues('1', 'rad').sin.value, 0.8414709848079, 'sin 1 rad'); close(T.trigValues('1', 'rad').cos.value, 0.5403023058681, 'cos 1 rad'); close(T.trigValues('1', 'rad').tan.value, 1.5574077246549, 'tan 1 rad');
    for (const [x, u] of [['abc', 'deg'], ['', 'deg'], ['pi/0', 'rad'], ['1e3', 'deg'], ['12 deg', 'deg']]) assert.throws(() => T.trigValues(x, u), e => thai(e.message), x);
  });
  ok('หน้าตรีโกณมิติ: ตารางมุม 0 30 45 60 90 ค่าแม่นตรงตรงค่าที่คิดไว้, ตารางสูตร, FAQ ≥ 5 ตรง JSON-LD, ลิงก์เข้าจากหน้าเดิม', () => {
    const h = read('ตรีโกณมิติ');
    const exp = { 0: ['0', '0', '1', '0'], 30: ['π/6', '1/2 = 0.5', '√3/2 ≈ 0.866025', '√3/3 ≈ 0.57735'], 45: ['π/4', '√2/2 ≈ 0.707107', '√2/2 ≈ 0.707107', '1'], 60: ['π/3', '√3/2 ≈ 0.866025', '1/2 = 0.5', '√3 ≈ 1.73205'], 90: ['π/2', '1', '0', 'ไม่นิยาม'] };
    for (const d in exp) assert.ok(h.includes('<tr data-trig-check="' + d + '"><td>' + d + '°</td>' + exp[d].map(x => '<td>' + x + '</td>').join('') + '</tr>'), d);
    for (const f of ['c² = a² + b² − 2ab cos C', 'a ÷ sin A = b ÷ sin B = c ÷ sin C', 'a² + b² = c²', 'A + B + C = 180°']) assert.ok(h.includes(f), f);
    assert.ok(h.includes('data-trig-tool') && h.includes('data-elec-tool') && !h.includes('data-tool-form') && h.includes('set3-ui.js?v='));
    assert.ok(!h.includes('sci-tools.js'), 'ไม่ต้องโหลด sci-tools.js');
    assert.ok(read('เครื่องคิดเลขวิทยาศาสตร์').includes('href="/ตรีโกณมิติ/"'));
    faqCheck(h, 'ตรีโกณมิติ');
  });

  // ---------------- ตัวเก็บประจุ ----------------
  ok('รหัสตัวเก็บประจุ 3 หลัก: ' + CAP.length + ' รหัสอ้างอิง (หลักที่ 3 = 0-7 เป็น 10ⁿ, 8 = ×0.01, 9 = ×0.1) วิธีทำมีทั้ง pF nF µF', () => {
    for (const [code, pf] of CAP) {
      const r = T.decodeCap(code);
      close(r.pf, pf, code); close(r.nf, pf / 1e3, code + ' nF'); close(r.uf, pf / 1e6, code + ' µF');
      assert.ok(r.steps.some(s => s.endsWith(r.text.pf)) && r.steps.some(s => s.endsWith(r.text.nf)) && r.steps.some(s => s.endsWith(r.text.uf)), code);
      noDot(r.steps, code);
    }
    const t = c => { const r = T.decodeCap(c); return [r.text.pf, r.text.nf, r.text.uf]; };
    assert.deepStrictEqual(t('104'), ['100,000 pF', '100 nF', '0.1 µF']); assert.deepStrictEqual(t('473'), ['47,000 pF', '47 nF', '0.047 µF']);
    assert.deepStrictEqual(t('229'), ['2.2 pF', '0.0022 nF', '0.0000022 µF']);
    assert.deepStrictEqual(t('105'), ['1,000,000 pF', '1,000 nF', '1 µF']); assert.deepStrictEqual(t(' 104 '), t('104'));
  });
  ok('ตัวอักษรค่าคลาดเคลื่อน B C D F G J K M Z ช่วงค่าจริงตรงกับที่คิดไว้ และตัวอักษร/รหัสที่ไม่รู้จักถูกปฏิเสธเป็นข้อความไทย', () => {
    // [รหัส, ข้อความค่าคลาดเคลื่อน, ต่ำสุด, สูงสุด]
    const TOL = [['104K', '±10%', '90 nF', '110 nF'], ['104J', '±5%', '95 nF', '105 nF'], ['473M', '±20%', '37.6 nF', '56.4 nF'], ['104Z', '+80% / −20%', '80 nF', '180 nF'],
      ['100D', '±0.5 pF', '9.5 pF', '10.5 pF'], ['229C', '±0.25 pF', '1.95 pF', '2.45 pF'], ['101F', '±1%', '99 pF', '101 pF'], ['221G', '±2%', '215.6 pF', '224.4 pF'], ['473J', '±5%', '44.65 nF', '49.35 nF'], ['104k', '±10%', '90 nF', '110 nF']];
    for (const [code, tol, lo, hi] of TOL) {
      const r = T.decodeCap(code);
      assert.deepStrictEqual([r.tol.label, r.tol.min, r.tol.max], [tol, lo, hi], code);
      assert.ok(r.steps[r.steps.length - 1].endsWith('ค่าจริงอยู่ระหว่าง ' + lo + ' ถึง ' + hi), code); noDot(r.steps, code);
    }
    for (const bad of ['', '10', '1045', 'abc', '104H', '104E', '000', '104KK', '10A', '4R7', '1.04', '-104', '0104']) assert.throws(() => T.decodeCap(bad), e => thai(e.message), bad);
    assert.deepStrictEqual(Object.keys(T.CAP_TOL).sort(), ['B', 'C', 'D', 'F', 'G', 'J', 'K', 'M', 'Z']);
  });
  const CONV = [[0.1, 'µF', ['100,000 pF', '100 nF', '0.1 µF']], [4700, 'pF', ['4,700 pF', '4.7 nF', '0.0047 µF']], [1, 'F', ['1,000,000,000,000 pF', '1,000,000,000 nF', '1,000,000 µF']], [22, 'nF', ['22,000 pF', '22 nF', '0.022 µF']],
    [1, 'mF', ['1,000,000,000 pF', '1,000,000 nF', '1,000 µF']], [0, 'pF', ['0 pF', '0 nF', '0 µF']], [470, 'nF', ['470,000 pF', '470 nF', '0.47 µF']], [2.2, 'µF', ['2,200,000 pF', '2,200 nF', '2.2 µF']], [1, 'pF', ['1 pF', '0.001 nF', '0.000001 µF']]];
  ok('แปลงหน่วย pF nF µF: ' + CONV.length + ' กรณี และต่ออนุกรม/ขนาน ' + CB.length + ' กรณีอ้างอิง (pF) วิธีทำลงท้ายตรงกับผล', () => {
    for (const [v, u, t] of CONV) {
      const r = T.convertCap(v, u); assert.deepStrictEqual([r.text.pF, r.text.nF, r.text['µF']], t, v + u);
      assert.ok(r.steps.length >= 1); noDot(r.steps, v + u);
    }
    for (const [mode, list, pf] of CB) {
      const r = T.combineCap(mode, list.map(([value, unit]) => ({ value, unit }))), id = mode + JSON.stringify(list);
      close(r.pf, pf, id); assert.ok(r.steps[r.steps.length - 1].endsWith(r.text), id); noDot(r.steps, id);
    }
    const tx = (m, l) => T.combineCap(m, l.map(([value, unit]) => ({ value, unit }))).text;
    assert.deepStrictEqual([tx('series', [[10, 'µF'], [10, 'µF']]), tx('series', [[100, 'nF'], [100, 'nF']]), tx('parallel', [[10, 'µF'], [22, 'µF']]), tx('parallel', [[100, 'pF'], [0.1, 'nF']]), tx('parallel', [[1, 'nF'], [2, 'nF'], [3, 'nF'], [4, 'nF']])],
      ['5 µF', '50 nF', '32 µF', '200 pF', '10 nF']);
    for (const [m, l] of [['series', [{ value: 1, unit: 'µF' }]], ['series', Array(7).fill({ value: 1, unit: 'µF' })], ['parallel', [{ value: 0, unit: 'µF' }, { value: 1, unit: 'µF' }]], ['series', [{ value: NaN, unit: 'nF' }, { value: 1, unit: 'nF' }]]])
      assert.throws(() => T.combineCap(m, l), e => thai(e.message));
    assert.throws(() => T.convertCap(-1, 'nF'), e => thai(e.message));
  });
  ok('หน้าตัวเก็บประจุ: ตารางรหัสตรงเครื่องคำนวณ, ตารางตัวอักษรค่าคลาดเคลื่อน, FAQ ≥ 5 ตรง JSON-LD, ลิงก์หน้าวงจรและค่าสี', () => {
    const h = read('ตัวเก็บประจุ');
    const rows = [...h.matchAll(/<tr data-cap-check="(\d+)">(.*?)<\/tr>/g)];
    assert.ok(rows.length >= 12);
    for (const [, c, body] of rows) { const r = T.decodeCap(c), cells = [...body.matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]); assert.deepStrictEqual(cells, [c, r.text.pf, r.text.nf, r.text.uf], c); }
    for (const [c, a, b, d] of [['104', '100,000', '100', '0.1'], ['103', '10,000', '10', '0.01'], ['473', '47,000', '47', '0.047'], ['221', '220', '0.22', '0.00022'], ['229', '2.2', '0.0022', '0.0000022']]) assert.ok(h.includes('<tr data-cap-check="' + c + '"><td>' + c + '</td><td>' + a + ' pF</td><td>' + b + ' nF</td><td>' + d + ' µF</td></tr>'), c);
    for (const [k, v] of [['J', '±5%'], ['K', '±10%'], ['M', '±20%'], ['Z', '+80% / −20%']]) assert.ok(h.includes('<tr><td>' + k + '</td><td>' + v + '</td></tr>'), k);
    assert.ok(h.includes('data-cap-tool') && h.includes('data-elec-tool') && !h.includes('data-tool-form'));
    for (const s of ['/วงจรอนุกรม-ขนาน/', '/ค่าสีตัวต้านทาน/', '/กฎของโอห์ม/']) assert.ok(h.includes('href="' + s + '"'), s);
    faqCheck(h, 'ตัวเก็บประจุ');
  });

  // ---------------- วงจรอนุกรม-ขนาน ----------------
  ok('วงจรอนุกรม-ขนาน: ' + CIR.length + ' กรณีอ้างอิง (R รวม, I รวม, P รวม, V I P ของแต่ละตัว) วิธีทำลงท้ายตรงกับผลและไม่ลงท้ายด้วยจุด', () => {
    for (const [mode, R, V, rt, it, pt, rows] of CIR) {
      const r = T.circuit(mode, R, V), id = mode + JSON.stringify(R) + '@' + V;
      close(r.total.R, rt, id + ' Rt'); close(r.total.I, it, id + ' I'); close(r.total.P, pt, id + ' P'); assert.strictEqual(r.rows.length, R.length);
      rows.forEach(([v, i, p], k) => { close(r.rows[k].V, v, id + ' V' + k); close(r.rows[k].I, i, id + ' I' + k); close(r.rows[k].P, p, id + ' P' + k); close(r.rows[k].R, R[k], id + ' R' + k); });
      assert.ok(r.steps[r.steps.length - 1].endsWith(r.total.text.P), id); assert.ok(r.steps.some(s => s.endsWith(r.total.text.R)), id);
      noDot(r.steps, id); assert.ok(!/-\d/.test(JSON.stringify(r.total.text)), id + ' ใช้ − ไม่ใช่ -');
    }
    const g = (m, R, V) => { const r = T.circuit(m, R, V); return [r.total.text.R, r.total.text.I, r.total.text.P]; };
    assert.deepStrictEqual(g('series', [1000, 2200, 3300], 12), ['6.5 kΩ', '1.846 mA', '22.15 mW']);
    assert.deepStrictEqual(g('parallel', [1000, 220], 12), ['180.3 Ω', '66.55 mA', '798.5 mW']);
    assert.deepStrictEqual(g('series', [1000, 2200], -12), ['3.2 kΩ', '−3.75 mA', '45 mW']);
    assert.deepStrictEqual(g('parallel', [100, 100], 12), ['50 Ω', '240 mA', '2.88 W']);
    assert.deepStrictEqual(g('series', [1e6, 2e6], 9), ['3 MΩ', '3 µA', '27 µW']);
    for (const [m, R, V] of [['series', [0, 100], 12], ['series', [100], 12], ['series', Array(7).fill(100), 12], ['parallel', [100, -5], 12], ['bad', [1, 2], 5], ['series', [100, 100], NaN], ['parallel', [100, NaN], 5]])
      assert.throws(() => T.circuit(m, R, V), e => thai(e.message), m + JSON.stringify(R));
    for (const [v, u, o] of [[4.7, 'kΩ', 4700], [1, 'MΩ', 1e6], [330, 'Ω', 330], [0.22, 'kΩ', 220]]) assert.strictEqual(T.toOhms(v, u), o);
  });
  ok('หน้าวงจรอนุกรม-ขนาน: ตารางตรงเครื่องคำนวณและค่าที่คิดไว้, ลิงก์หน้ากฎของโอห์มและค่าสีตัวต้านทาน, FAQ ≥ 5 ตรง JSON-LD', () => {
    const h = read('วงจรอนุกรม-ขนาน');
    const LIST = [[100, 100], [1000, 1000], [1000, 2200], [220, 330], [1000, 2200, 3300], [10000, 10000, 10000, 10000]];
    LIST.forEach((l, i) => {
      const s = T.circuit('series', l, 12), p = T.circuit('parallel', l, 12);
      const row = h.match(new RegExp('<tr data-cir-check="' + i + '">(.*?)</tr>')); assert.ok(row, 'แถว ' + i);
      const cells = [...row[1].matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]);
      assert.deepStrictEqual(cells.slice(1), [s.total.text.R, s.total.text.I, p.total.text.R, p.total.text.I], 'แถว ' + i);
    });
    // ค่าที่คิดไว้ล่วงหน้า (ตัวต้านทาน, R อนุกรม, I อนุกรม, R ขนาน, I ขนาน ที่ 12 V)
    for (const [i, a, b, c, d, e] of [[0, '100 Ω + 100 Ω', '200 Ω', '60 mA', '50 Ω', '240 mA'], [2, '1 kΩ + 2.2 kΩ', '3.2 kΩ', '3.75 mA', '687.5 Ω', '17.45 mA'], [4, '1 kΩ + 2.2 kΩ + 3.3 kΩ', '6.5 kΩ', '1.846 mA', '569 Ω', '21.09 mA']])
      assert.ok(h.includes('<tr data-cir-check="' + i + '"><td>' + a + '</td><td>' + b + '</td><td>' + c + '</td><td>' + d + '</td><td>' + e + '</td></tr>'), String(i) + ' ' + a);
    for (const s of ['/กฎของโอห์ม/', '/ค่าสีตัวต้านทาน/']) assert.ok(h.includes('href="' + s + '"'), s);
    assert.ok(h.includes('data-circuit-tool') && h.includes('data-elec-tool') && !h.includes('data-tool-form') && h.includes('set3-tools.js?v='));
    faqCheck(h, 'วงจรอนุกรม-ขนาน');
  });
  ok('หน้าใหม่ 4 หน้า: set3-tools.js/set3-ui.js ถูกคัดลอกไป assets, banner จับคู่แอปถูก, ไฟล์ UI ไม่ใช้ eval', () => {
    for (const f of ['set3-tools.js', 'set3-ui.js']) assert.ok(fs.existsSync(path.join(live, 'assets', f)), f);
    // 15 Dec 2026: banner มาจาก page-apps.json (ตารางธาตุ ตัวเก็บประจุ วงจร ไม่มีแอปที่มีฟีเจอร์นี้ = ไม่มีแบนเนอร์)
    const { getBanner, expected } = require('./qa-menu.js');
    assert.deepStrictEqual(getBanner(live).pages, expected);
    for (const s of ['ตารางธาตุ', 'ตรีโกณมิติ', 'ตัวเก็บประจุ', 'วงจรอนุกรม-ขนาน']) { const h = read(s); assert.ok(h.includes('<th>') && /<h1>[^<]+<\/h1>/.test(h), s); }
    for (const f of ['set3-tools.js', 'set3-ui.js']) { const src = fs.readFileSync(path.join(__dirname, f), 'utf8'); assert.ok(!/eval\(|new Function|document\.write/.test(src), f); }
  });

  function faqCheck(h, slug) {
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const faq = ld.flatMap(x => x['@graph'] || [x]).find(x => x['@type'] === 'FAQPage');
    assert.ok(faq && faq.mainEntity.length >= 5, slug + ' FAQ JSON-LD ≥ 5');
    const sec = h.match(/<h2>คำถามที่พบบ่อย<\/h2>([\s\S]*?)<\/section>/)[1], qs = [...sec.matchAll(/<h3>(.*?)<\/h3>/g)].map(m => m[1].replace(/&amp;/g, '&'));
    assert.deepStrictEqual(faq.mainEntity.map(q => q.name), qs, slug + ' คำถามบนหน้าตรง JSON-LD');
    const sm = fs.readFileSync(path.join(live, 'sitemap.xml'), 'utf8');
    assert.ok(sm.includes('/' + slug + '/') || sm.includes(encodeURI('/' + slug + '/')), slug + ' sitemap');
  }
};
