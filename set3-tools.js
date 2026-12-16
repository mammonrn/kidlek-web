/* เครื่องมือชุดที่ 3 (14 Dec 2026): ตารางธาตุ · ตรีโกณมิติ · ตัวเก็บประจุ · วงจรอนุกรม-ขนาน
 * ใช้ได้ทั้งเบราว์เซอร์ (window.Set3Tools) และ Node (qa-set3.js)
 * แหล่งข้อมูล
 *  - มวลอะตอม: SciTools.ATOMIC_WEIGHTS ใน sci-tools.js ชุดเดียวกับหน้าคำนวณมวลโมเลกุล (เรียงตามเลขอะตอม 1-118)
 *  - หมู่และคาบ: คำนวณจากความยาวคาบ 2, 8, 8, 18, 18, 32, 32 · แลนทาไนด์ (57-71) และแอกทิไนด์ (89-103) จัดแถวแยกและนับเป็นหมู่ 3
 *  - รหัสตัวเก็บประจุ 3 หลัก (IEC 60062): หลักที่ 3 เป็นตัวคูณ 10 ยกกำลัง 0-7, 8 = ×0.01, 9 = ×0.1 หน่วยพิโกฟารัด
 *    ตัวอักษรค่าคลาดเคลื่อน B C D F G J K M Z ตามมาตรฐาน IEC 60062:2016+A1:2019 (Marking codes for resistors and capacitors)
 *  - ตรีโกณมิติ: กฎของไซน์ a/sin A = b/sin B = c/sin C · กฎของโคไซน์ c² = a² + b² − 2ab cos C
 *  - วงจร: อนุกรม R = ΣRi · ขนาน 1/R = Σ1/Ri · V = IR · P = VI
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(function () { return require('./sci-tools.js'); });
  else root.Set3Tools = factory(function () { return root.SciTools; });
})(typeof self !== 'undefined' ? self : this, function (getSci) {
  'use strict';
  var MINUS = '−', PI = Math.PI;

  // ---------------- ตัวช่วยจัดรูปตัวเลข ----------------
  function group(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function supText(n) {
    var s = String(Math.abs(n)).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(Number(d)); });
    return (n < 0 ? '⁻' : '') + s;
  }
  function subText(n) { return String(n).replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'.charAt(Number(d)); }); }
  /** ตัวเลขนัยสำคัญไม่เกิน sig หลัก ตัดศูนย์ท้าย คั่นหลักพัน ใช้ − (U+2212) เมื่อติดลบ ค่าเล็กมากหรือใหญ่มากเป็น a × 10ⁿ */
  function plain(x, sig) {
    if (!isFinite(x)) return String(x);
    if (x === 0) return '0';
    sig = sig || 6;
    var neg = x < 0, r = Number(Math.abs(x).toPrecision(sig)), out;
    if (r < 1e-6 || r >= 1e15) {
      var parts = r.toExponential(sig - 1).split('e'), mant = parts[0];
      if (mant.indexOf('.') >= 0) mant = mant.replace(/0+$/, '').replace(/\.$/, '');
      out = mant + ' × 10' + supText(parseInt(parts[1], 10));
    } else {
      var e = parseInt(r.toExponential().split('e')[1], 10), dec = Math.min(20, Math.max(0, sig - 1 - e));
      var s = r.toFixed(dec);
      if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
      var pp = s.split('.');
      out = group(pp[0]) + (pp[1] ? '.' + pp[1] : '');
    }
    return (neg ? MINUS : '') + out;
  }
  /** '=' เมื่อค่าที่แสดงตรงกับค่าจริง '≈' เมื่อถูกปัด */
  function eq(x, sig) {
    sig = sig || 6;
    var a = Math.abs(x), r = Number(a.toPrecision(sig));
    return Math.abs(r - a) > 1e-9 * a ? '≈' : '=';
  }
  function num(text) {
    var s = String(text == null ? '' : text).trim().replace(/−/g, '-');
    // จุลภาครับเฉพาะคั่นหลักพัน (1,200) ส่วน 4,7 ที่ตั้งใจเป็นทศนิยมถือว่าไม่ใช่ตัวเลข ไม่อ่านเป็น 47
    if (s.indexOf(',') >= 0) { if (!/^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) return NaN; s = s.replace(/,/g, ''); }
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }
  function deg(rad) { return rad * 180 / PI; }
  function rad(d) { return d * PI / 180; }
  /** เลือกหน่วยที่ตัวเลขอยู่ในช่วง 1 ถึง 999 ถ้าเป็นไปได้ scales เรียงจากใหญ่ไปเล็ก */
  function eng(x, scales, sig) {
    sig = sig || 4;
    var a = Math.abs(x), pick = scales[scales.length - 1];
    if (a === 0) pick = scales.filter(function (sc) { return sc[0] === 1; })[0] || pick;
    else for (var i = 0; i < scales.length; i++) {
      if (Number((a / scales[i][0]).toPrecision(sig)) >= 1) { pick = scales[i]; break; }
    }
    return { text: plain(x / pick[0], sig) + ' ' + pick[1], unit: pick[1], scale: pick[0] };
  }
  /** ข้อความผลลัพธ์ในขั้นตอน: = ค่าหน่วยฐาน (= ค่าหน่วยที่เหมาะ ถ้าต่างกัน) */
  function resText(x, scales, base, sig) {
    sig = sig || 4;
    var e = eng(x, scales, sig), b = plain(x, sig) + ' ' + base;
    return eq(x, sig) + ' ' + b + (e.unit !== base ? ' = ' + e.text : '');
  }

  // ---------------- ตารางธาตุ ----------------
  var ELEMENTS = [
    ['H', 'ไฮโดรเจน', 'Hydrogen'], ['He', 'ฮีเลียม', 'Helium'], ['Li', 'ลิเทียม', 'Lithium'], ['Be', 'เบริลเลียม', 'Beryllium'],
    ['B', 'โบรอน', 'Boron'], ['C', 'คาร์บอน', 'Carbon'], ['N', 'ไนโตรเจน', 'Nitrogen'], ['O', 'ออกซิเจน', 'Oxygen'],
    ['F', 'ฟลูออรีน', 'Fluorine'], ['Ne', 'นีออน', 'Neon'], ['Na', 'โซเดียม', 'Sodium'], ['Mg', 'แมกนีเซียม', 'Magnesium'],
    ['Al', 'อะลูมิเนียม', 'Aluminium'], ['Si', 'ซิลิคอน', 'Silicon'], ['P', 'ฟอสฟอรัส', 'Phosphorus'], ['S', 'กำมะถัน', 'Sulfur'],
    ['Cl', 'คลอรีน', 'Chlorine'], ['Ar', 'อาร์กอน', 'Argon'], ['K', 'โพแทสเซียม', 'Potassium'], ['Ca', 'แคลเซียม', 'Calcium'],
    ['Sc', 'สแกนเดียม', 'Scandium'], ['Ti', 'ไทเทเนียม', 'Titanium'], ['V', 'วาเนเดียม', 'Vanadium'], ['Cr', 'โครเมียม', 'Chromium'],
    ['Mn', 'แมงกานีส', 'Manganese'], ['Fe', 'เหล็ก', 'Iron'], ['Co', 'โคบอลต์', 'Cobalt'], ['Ni', 'นิกเกิล', 'Nickel'],
    ['Cu', 'ทองแดง', 'Copper'], ['Zn', 'สังกะสี', 'Zinc'], ['Ga', 'แกลเลียม', 'Gallium'], ['Ge', 'เจอร์เมเนียม', 'Germanium'],
    ['As', 'สารหนู', 'Arsenic'], ['Se', 'ซีลีเนียม', 'Selenium'], ['Br', 'โบรมีน', 'Bromine'], ['Kr', 'คริปทอน', 'Krypton'],
    ['Rb', 'รูบิเดียม', 'Rubidium'], ['Sr', 'สตรอนเชียม', 'Strontium'], ['Y', 'อิตเทรียม', 'Yttrium'], ['Zr', 'เซอร์โคเนียม', 'Zirconium'],
    ['Nb', 'ไนโอเบียม', 'Niobium'], ['Mo', 'โมลิบดีนัม', 'Molybdenum'], ['Tc', 'เทคนีเชียม', 'Technetium'], ['Ru', 'รูทีเนียม', 'Ruthenium'],
    ['Rh', 'โรเดียม', 'Rhodium'], ['Pd', 'แพลเลเดียม', 'Palladium'], ['Ag', 'เงิน', 'Silver'], ['Cd', 'แคดเมียม', 'Cadmium'],
    ['In', 'อินเดียม', 'Indium'], ['Sn', 'ดีบุก', 'Tin'], ['Sb', 'พลวง', 'Antimony'], ['Te', 'เทลลูเรียม', 'Tellurium'],
    ['I', 'ไอโอดีน', 'Iodine'], ['Xe', 'ซีนอน', 'Xenon'], ['Cs', 'ซีเซียม', 'Caesium'], ['Ba', 'แบเรียม', 'Barium'],
    ['La', 'แลนทานัม', 'Lanthanum'], ['Ce', 'ซีเรียม', 'Cerium'], ['Pr', 'เพรซีโอดิเมียม', 'Praseodymium'], ['Nd', 'นีโอดิเมียม', 'Neodymium'],
    ['Pm', 'โพรมีเทียม', 'Promethium'], ['Sm', 'ซาแมเรียม', 'Samarium'], ['Eu', 'ยูโรเพียม', 'Europium'], ['Gd', 'แกโดลิเนียม', 'Gadolinium'],
    ['Tb', 'เทอร์เบียม', 'Terbium'], ['Dy', 'ดิสโพรเซียม', 'Dysprosium'], ['Ho', 'โฮลเมียม', 'Holmium'], ['Er', 'เออร์เบียม', 'Erbium'],
    ['Tm', 'ทูเลียม', 'Thulium'], ['Yb', 'อิตเทอร์เบียม', 'Ytterbium'], ['Lu', 'ลูทีเชียม', 'Lutetium'], ['Hf', 'แฮฟเนียม', 'Hafnium'],
    ['Ta', 'แทนทาลัม', 'Tantalum'], ['W', 'ทังสเตน', 'Tungsten'], ['Re', 'รีเนียม', 'Rhenium'], ['Os', 'ออสเมียม', 'Osmium'],
    ['Ir', 'อิริเดียม', 'Iridium'], ['Pt', 'แพลทินัม', 'Platinum'], ['Au', 'ทองคำ', 'Gold'], ['Hg', 'ปรอท', 'Mercury'],
    ['Tl', 'แทลเลียม', 'Thallium'], ['Pb', 'ตะกั่ว', 'Lead'], ['Bi', 'บิสมัท', 'Bismuth'], ['Po', 'พอโลเนียม', 'Polonium'],
    ['At', 'แอสทาทีน', 'Astatine'], ['Rn', 'เรดอน', 'Radon'], ['Fr', 'แฟรนเซียม', 'Francium'], ['Ra', 'เรเดียม', 'Radium'],
    ['Ac', 'แอกทิเนียม', 'Actinium'], ['Th', 'ทอเรียม', 'Thorium'], ['Pa', 'โพรแทกทิเนียม', 'Protactinium'], ['U', 'ยูเรเนียม', 'Uranium'],
    ['Np', 'เนปทูเนียม', 'Neptunium'], ['Pu', 'พลูโทเนียม', 'Plutonium'], ['Am', 'อเมริเซียม', 'Americium'], ['Cm', 'คูเรียม', 'Curium'],
    ['Bk', 'เบอร์คีเลียม', 'Berkelium'], ['Cf', 'แคลิฟอร์เนียม', 'Californium'], ['Es', 'ไอน์สไตเนียม', 'Einsteinium'], ['Fm', 'เฟอร์เมียม', 'Fermium'],
    ['Md', 'เมนเดลีเวียม', 'Mendelevium'], ['No', 'โนเบเลียม', 'Nobelium'], ['Lr', 'ลอว์เรนเซียม', 'Lawrencium'], ['Rf', 'รัทเทอร์ฟอร์เดียม', 'Rutherfordium'],
    ['Db', 'ดุบเนียม', 'Dubnium'], ['Sg', 'ซีบอร์เกียม', 'Seaborgium'], ['Bh', 'โบห์เรียม', 'Bohrium'], ['Hs', 'ฮาสเซียม', 'Hassium'],
    ['Mt', 'ไมต์เนเรียม', 'Meitnerium'], ['Ds', 'ดาร์มสตัดเทียม', 'Darmstadtium'], ['Rg', 'เรินต์เกเนียม', 'Roentgenium'], ['Cn', 'โคเปอร์นิเซียม', 'Copernicium'],
    ['Nh', 'นิโฮเนียม', 'Nihonium'], ['Fl', 'เฟลโรเวียม', 'Flerovium'], ['Mc', 'มอสโกเวียม', 'Moscovium'], ['Lv', 'ลิเวอร์มอเรียม', 'Livermorium'],
    ['Ts', 'เทนเนสซีน', 'Tennessine'], ['Og', 'โอกาเนสซอน', 'Oganesson']
  ];
  var PERIOD_LEN = [2, 8, 8, 18, 18, 32, 32];

  /** ตำแหน่งในตาราง: คาบ ลำดับในคาบ และหมู่ (แลนทาไนด์/แอกทิไนด์ = หมู่ 3 แถวแยก) */
  function placeOf(z) {
    var start = 1, p, pos, len;
    for (p = 0; p < 7; p++) {
      if (z < start + PERIOD_LEN[p]) { pos = z - start + 1; len = PERIOD_LEN[p]; break; }
      start += PERIOD_LEN[p];
    }
    var period = p + 1, g, series = null;
    if (period === 1) g = pos === 1 ? 1 : 18;
    else if (period <= 3) g = pos <= 2 ? pos : pos + 10;
    else if (period <= 5) g = pos;
    else if (pos <= 2) g = pos;
    else if (pos <= 17) { g = 3; series = period === 6 ? 'lanthanide' : 'actinide'; }
    else g = pos - 14;
    return { period: period, pos: pos, len: len, group: g, series: series, before: z - pos };
  }
  // ธาตุที่ไม่มีมวลอะตอมมาตรฐาน (Tc) แสดงเลขมวลในวงเล็บเหลี่ยม เช่น [98] ตาม Royal Society of Chemistry

  /* ชื่อหมู่แบบ A/B ตามที่หนังสือเรียนเคมีไทยใช้ (ระบบ U.S.): หมู่ 1-2 = IA IIA, หมู่ 3-7 = IIIB-VIIB, หมู่ 8 9 10 = VIIIB (3 คอลัมน์),
   * หมู่ 11-12 = IB IIB, หมู่ 13-18 = IIIA-VIIIA
   * แหล่ง: หนังสือเรียนรายวิชาเพิ่มเติมวิทยาศาสตร์และเทคโนโลยี เคมี เล่ม 1 (สถาบันส่งเสริมการสอนวิทยาศาสตร์และเทคโนโลยี) บทตารางธาตุ
   * ใช้ชื่อหมู่ IA IIA ... VIIIA และตำราเคมีทั่วไปภาษาไทย เช่น บทที่ 2 ตารางธาตุและสมบัติของตารางธาตุ มหาวิทยาลัยราชภัฏบุรีรัมย์
   * https://blog.bru.ac.th/wp-content/uploads/bp-attachments/36611/ch-2-periodic-table.pdf (หมู่ A มี IA ถึง VIIIA, หมู่ B มี IB ถึง VIIIB,
   * ธาตุในเขต d นับซ้ายไปขวา IIIB IVB VB VIB VIIB VIIIB IB IIB และตารางในเอกสารวาง VIIIB ไว้เหนือหมู่ 8 9 10) */
  var GROUP_AB = [null, 'IA', 'IIA', 'IIIB', 'IVB', 'VB', 'VIB', 'VIIB', 'VIIIB', 'VIIIB', 'VIIIB', 'IB', 'IIB', 'IIIA', 'IVA', 'VA', 'VIA', 'VIIA', 'VIIIA'];
  /* หมวดธาตุตามคอลัมน์ GroupBlock ของ PubChem Periodic Table (ไฟล์ data/pubchem-elements.json ดึง 2026-12-15)
   * รหัสเรียงตามเลขอะตอม 1-118 */
  var CATEGORY_CODES = 'ngaemnnnhgaepmnnhgaettttttttttpmmnhgaettttttttttppmmhgaellllllllllllllltttttttttpppmhgaeccccccccccccccctttttttttpppphg';
  var CATEGORIES = {
    a: { th: 'โลหะแอลคาไล', en: 'Alkali metal' }, e: { th: 'โลหะแอลคาไลน์เอิร์ท', en: 'Alkaline earth metal' },
    t: { th: 'โลหะแทรนซิชัน', en: 'Transition metal' }, l: { th: 'แลนทาไนด์', en: 'Lanthanide' }, c: { th: 'แอกทิไนด์', en: 'Actinide' },
    p: { th: 'โลหะหลังแทรนซิชัน', en: 'Post-transition metal' }, m: { th: 'ธาตุกึ่งโลหะ', en: 'Metalloid' }, n: { th: 'อโลหะ', en: 'Nonmetal' },
    h: { th: 'แฮโลเจน', en: 'Halogen' }, g: { th: 'แก๊สมีสกุล', en: 'Noble gas' }
  };
  var CATEGORY_ORDER = ['a', 'e', 't', 'l', 'c', 'p', 'm', 'n', 'h', 'g'];
  function groupLabel(g) { return 'หมู่ ' + g + ' (' + GROUP_AB[g] + ')'; }
  /** ตำแหน่งเป็นคำพูด เช่น หมู่ 8 (VIIIB) คอลัมน์ที่ 8 · คาบ 4 แถวที่ 4 */
  function positionText(pl) {
    if (pl.series) {
      var name = pl.series === 'lanthanide' ? 'แลนทาไนด์' : 'แอกทิไนด์';
      return groupLabel(3) + ' แถว' + name + 'ใต้ตาราง ช่องที่ ' + (pl.pos - 2) + ' · คาบ ' + pl.period + ' แถวที่ ' + pl.period;
    }
    return groupLabel(pl.group) + ' คอลัมน์ที่ ' + pl.group + ' · คาบ ' + pl.period + ' แถวที่ ' + pl.period;
  }

  /* ---- ข้อมูลรายธาตุจาก PubChem (data/pubchem-elements.json → assets/pt-data.js ตอน build) ----
   * ช่องว่างในไฟล์ = PubChem ไม่มีข้อมูล แสดง "ไม่มีข้อมูล" ห้ามเดา */
  var NO_DATA = 'ไม่มีข้อมูล';
  var CORES = { He: '1s2', Ne: '[He] 2s2 2p6', Ar: '[Ne] 3s2 3p6', Kr: '[Ar] 3d10 4s2 4p6', Xe: '[Kr] 4d10 5s2 5p6', Rn: '[Xe] 4f14 5d10 6s2 6p6' };
  var L_ORDER = { s: 0, p: 1, d: 2, f: 3 };
  /** แตกการจัดอิเล็กตรอนเป็นรายการออร์บิทัล [{n, l, e}] (ขยายแก๊สมีสกุลในวงเล็บ) */
  function orbitals(config) {
    var out = [];
    String(config).replace(/\(.*?\)/g, ' ').replace(/\]/g, '] ').trim().split(/\s+/).forEach(function (t) {
      if (!t) return;
      var core = /^\[(\w+)\]$/.exec(t);
      if (core) { out = out.concat(orbitals(CORES[core[1]])); return; }
      var m = /^(\d)([spdf])(\d+)$/.exec(t);
      if (!m) throw new Error('อ่านการจัดอิเล็กตรอนไม่ได้: ' + t);
      out.push({ n: Number(m[1]), l: m[2], e: Number(m[3]) });
    });
    return out;
  }
  function shells(config) {
    var s = [];
    orbitals(config).forEach(function (o) { while (s.length < o.n) s.push(0); s[o.n - 1] += o.e; });
    return s;
  }
  function fullConfig(config) {
    return orbitals(config).slice().sort(function (a, b) { return a.n - b.n || L_ORDER[a.l] - L_ORDER[b.l]; })
      .map(function (o) { return o.n + o.l + o.e; }).join(' ');
  }
  function sup(t) { return String(t).replace(/([spdf])(\d+)/g, function (_, l, d) { return l + d.replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]; }); }); }
  var STATE_TH = { Solid: 'ของแข็ง', Liquid: 'ของเหลว', Gas: 'แก๊ส', 'Expected to be a Solid': 'คาดว่าเป็นของแข็ง', 'Expected to be a Gas': 'คาดว่าเป็นแก๊ส' };
  var STATE_CODE = { Solid: 's', Liquid: 'l', Gas: 'g', 'Expected to be a Solid': 'x', 'Expected to be a Gas': 'x' };
  var EV_TO_KJ = 96.485; // 1 eV ต่ออนุภาค = 96.485 kJ/mol (ค่าคงที่ฟาราเดย์ 96485 C/mol)
  function round(x, d) { var f = Math.pow(10, d); return Math.round(x * f) / f; }
  /** row = {ชื่อคอลัมน์ PubChem: ค่าข้อความ} ของธาตุ z คืนรายการค่าพร้อมคำอธิบายไทย */
  function details(z, row) {
    z = Number(z);
    if (!row || Number(row.AtomicNumber) !== z) throw new Error('ข้อมูล PubChem ไม่ตรงเลขอะตอม ' + z);
    var cfg = row.ElectronConfiguration, note = /\((calculated|predicted)\)/.exec(cfg), sh = shells(cfg), period = placeOf(z).period;
    while (sh.length < period) sh.push(0); // เช่น Pd [Kr]4d10 อยู่คาบ 5 แต่ไม่มีอิเล็กตรอนใน n = 5 จึงเป็น 2, 8, 18, 18, 0
    var val = sh[sh.length - 1], empty = val === 0 ? ' ธาตุนี้ไม่มีอิเล็กตรอนในระดับนอกสุดตามข้อมูล PubChem ระดับถัดเข้าไปมี ' + sh[sh.length - 2] + ' ตัว' : '';
    var est = note ? ' (ค่าคำนวณหรือคาดการณ์ตาม PubChem เพราะธาตุนี้สังเคราะห์ได้น้อยมาก)' : '';
    function num(v) { return v === '' || v == null ? null : Number(v); }
    var en = num(row.Electronegativity), ie = num(row.IonizationEnergy), rad = num(row.AtomicRadius), mp = num(row.MeltingPoint), bp = num(row.BoilingPoint), d = num(row.Density);
    function temp(k) { return k === null ? NO_DATA : k + ' K (' + round(k - 273.15, 2) + ' °C)'; }
    var items = [
      { key: 'shell', label: 'การจัดอิเล็กตรอนตามระดับพลังงาน', value: sh.join(', '), note: 'จำนวนอิเล็กตรอนในระดับพลังงาน n = 1 ถึง ' + sh.length + ' นับจากในออกนอก' + est },
      { key: 'orbital', label: 'การจัดอิเล็กตรอนตามออร์บิทัล', value: sup(cfg.replace(/\s*\(.*?\)/g, '')), note: 'เขียนเต็มคือ ' + sup(fullConfig(cfg)) + est },
      { key: 'valence', label: 'เวเลนซ์อิเล็กตรอน', value: String(val), note: 'จำนวนอิเล็กตรอนในระดับพลังงานนอกสุด (n = ' + sh.length + ' ตามคาบ ' + period + ')' + empty + est },
      { key: 'ox', label: 'เลขออกซิเดชันที่พบบ่อย', value: row.OxidationStates || NO_DATA, note: 'ประจุที่ธาตุนี้มักมีเมื่อเกิดสารประกอบ' },
      { key: 'en', label: 'ค่าอิเล็กโทรเนกาติวิตี (พอลิง)', value: en === null ? NO_DATA : String(en), note: 'ความสามารถในการดึงอิเล็กตรอนเข้าหาตัวเมื่อสร้างพันธะ ยิ่งมากยิ่งดึงเก่ง ฟลูออรีนสูงสุด 3.98' },
      { key: 'ie', label: 'พลังงานไอออไนเซชันลำดับที่ 1', value: ie === null ? NO_DATA : ie + ' eV (' + round(ie * EV_TO_KJ, 1) + ' kJ/mol)', note: 'พลังงานน้อยที่สุดที่ดึงอิเล็กตรอนตัวแรกออกจากอะตอมในสถานะแก๊ส ค่ายิ่งมากยิ่งเสียอิเล็กตรอนยาก' },
      { key: 'radius', label: 'รัศมีอะตอม', value: rad === null ? NO_DATA : rad + ' pm', note: 'เป็นรัศมีแวนเดอร์วาลส์ตามที่ PubChem ให้ไว้ (1 pm = 10⁻¹² เมตร) ค่าจะมากกว่ารัศมีโคเวเลนต์ในหนังสือเรียน' },
      { key: 'mp', label: 'จุดหลอมเหลว', value: temp(mp), note: 'อุณหภูมิที่ของแข็งเริ่มกลายเป็นของเหลว' },
      { key: 'bp', label: 'จุดเดือด', value: temp(bp), note: 'อุณหภูมิที่ของเหลวกลายเป็นแก๊สที่ความดัน 1 บรรยากาศ' },
      { key: 'density', label: 'ความหนาแน่น', value: d === null ? NO_DATA : d + ' g/cm³', note: 'มวลต่อปริมาตร 1 ลูกบาศก์เซนติเมตร' + (d !== null && d < 0.01 ? ' แก๊สจึงมีค่าน้อยมาก' : '') },
      { key: 'state', label: 'สถานะที่อุณหภูมิห้อง', value: STATE_TH[row.StandardState] || NO_DATA, note: 'สถานะมาตรฐานตาม PubChem' }
    ];
    return { z: z, shells: sh, valence: val, estimated: !!note, en: en, state: STATE_CODE[row.StandardState] || null, items: items };
  }
  /** แปลงตาราง PubChem {columns, rows} เป็นออบเจกต์ของธาตุ z */
  function pubchemRow(data, z) {
    var r = data && data.rows && data.rows[Number(z) - 1], o = {};
    if (!r) return null;
    data.columns.forEach(function (c, i) { o[c] = r[i]; });
    return o;
  }
  function weightText(w, sym) { var S = getSci(); return S.NO_STANDARD_WEIGHT && S.NO_STANDARD_WEIGHT[sym] ? '[' + w + ']' : String(w); }

  function element(z) {
    var S = getSci(), W = S.ATOMIC_WEIGHTS;
    z = Number(z);
    if (!(z >= 1 && z <= 118 && z === Math.floor(z))) throw new Error('เลขอะตอมต้องเป็นจำนวนเต็ม 1 ถึง 118');
    var e = ELEMENTS[z - 1], sym = e[0], pl = placeOf(z), w = W[sym];
    var steps = [e[1] + ' (' + sym + ') เป็นธาตุลำดับที่ ' + z + ' ของตาราง จึงมีเลขอะตอม ' + z + ' (โปรตอน ' + z + ' ตัว)'];
    var lens = PERIOD_LEN.slice(0, pl.period - 1);
    if (pl.period === 1) steps.push('คาบ 1 เริ่มที่เลขอะตอม 1 และมี 2 ธาตุ ธาตุนี้เป็นตัวที่ ' + pl.pos + ' ของคาบ');
    else steps.push('คาบ 1 ถึง ' + (pl.period - 1) + ' มีธาตุ ' + lens.join(' + ') + ' = ' + pl.before + ' ตัว คาบ ' + pl.period + ' จึงเริ่มที่เลขอะตอม ' + (pl.before + 1) + ' (มี ' + pl.len + ' ธาตุ) ธาตุนี้เป็นตัวที่ ' + z + ' − ' + pl.before + ' = ' + pl.pos + ' ของคาบ');
    var gtxt;
    if (pl.period === 1) gtxt = pl.pos === 1 ? 'ตัวที่ 1 ของคาบ 1 อยู่หมู่ 1' : 'ฮีเลียมเป็นตัวที่ 2 ของคาบ 1 จัดไว้หมู่ 18 กับก๊าซเฉื่อย';
    else if (pl.period <= 3) gtxt = pl.pos <= 2 ? 'ตัวที่ ' + pl.pos + ' ของคาบ ' + pl.period + ' อยู่หมู่ ' + pl.pos : 'คาบ ' + pl.period + ' ไม่มีหมู่ 3 ถึง 12 ตัวที่ ' + pl.pos + ' จึงอยู่หมู่ ' + pl.pos + ' + 10 = ' + pl.group;
    else if (pl.period <= 5) gtxt = 'คาบ ' + pl.period + ' มี 18 ธาตุเรียงครบหมู่ 1 ถึง 18 ตัวที่ ' + pl.pos + ' จึงอยู่หมู่ ' + pl.group;
    else if (pl.pos <= 2) gtxt = 'ตัวที่ ' + pl.pos + ' ของคาบ ' + pl.period + ' อยู่หมู่ ' + pl.pos;
    else if (pl.series) gtxt = 'ตัวที่ ' + pl.pos + ' ของคาบ ' + pl.period + ' เป็น' + (pl.series === 'lanthanide' ? 'แลนทาไนด์ (ตัวที่ 3 ถึง 17 ของคาบ 6)' : 'แอกทิไนด์ (ตัวที่ 3 ถึง 17 ของคาบ 7)') + ' จัดเป็นแถวแยกใต้ตารางและนับเป็นหมู่ 3';
    else gtxt = 'คาบ ' + pl.period + ' มี 15 ธาตุในแถวแยก ตัวที่ ' + pl.pos + ' จึงอยู่หมู่ ' + pl.pos + ' − 14 = ' + pl.group;
    steps.push(gtxt + ' ชื่อหมู่แบบหนังสือเรียนไทยคือ ' + GROUP_AB[pl.group]);
    steps.push('มวลอะตอม = ' + weightText(w, sym) + ' g/mol (ค่าชุดเดียวกับหน้าคำนวณมวลโมเลกุล)' + (weightText(w, sym) !== String(w) ? ' ไม่มีมวลอะตอมมาตรฐาน ตัวเลขในวงเล็บเหลี่ยมคือเลขมวลของไอโซโทปที่อายุยืนที่สุด ตาม Royal Society of Chemistry' : ''));
    steps.push('สรุป ' + e[1] + ' (' + sym + ') เลขอะตอม ' + z + (pl.series ? ' เป็น' + (pl.series === 'lanthanide' ? 'แลนทาไนด์' : 'แอกทิไนด์') : '') + ' อยู่คาบ ' + pl.period + ' หมู่ ' + pl.group);
    var cat = CATEGORY_CODES.charAt(z - 1);
    return { z: z, symbol: sym, th: e[1], en: e[2], weight: w, weightText: weightText(w, sym), period: pl.period, group: pl.group, series: pl.series, pos: pl.pos,
      groupAB: GROUP_AB[pl.group], category: cat, categoryTh: CATEGORIES[cat].th, position: positionText(pl), steps: steps };
  }
  /** ค้นจากเลขอะตอม สัญลักษณ์ หรือชื่อไทย/อังกฤษ คืนเลขอะตอม หรือ null */
  function findElement(q) {
    q = String(q == null ? '' : q).trim();
    if (!q) return null;
    if (/^\d+$/.test(q)) { var n = Number(q); return n >= 1 && n <= 118 ? n : null; }
    var low = q.toLowerCase(), i;
    if (q === 'ทอง') return 79; // คนไทยเรียกทองคำว่าทอง ไม่ใช่ทองแดง
    for (i = 0; i < 118; i++) if (ELEMENTS[i][0].toLowerCase() === low || ELEMENTS[i][1] === q || ELEMENTS[i][2].toLowerCase() === low) return i + 1;
    if (q.length >= 2) for (i = 0; i < 118; i++) if (ELEMENTS[i][1].indexOf(q) === 0 || ELEMENTS[i][2].toLowerCase().indexOf(low) === 0) return i + 1;
    return null;
  }
  /** ตำแหน่งช่องในตาราง: rows 1-7 × หมู่ 1-18 และแถวแยกแลนทาไนด์ (57-71) แอกทิไนด์ (89-103) */
  function layout() {
    var cells = [];
    for (var z = 1; z <= 118; z++) {
      var pl = placeOf(z);
      if (pl.series) cells.push({ z: z, row: pl.period === 6 ? 8 : 9, col: pl.pos - 2, f: true });
      else cells.push({ z: z, row: pl.period, col: pl.group, f: false });
    }
    return cells;
  }

  // ---------------- ตรีโกณมิติ ----------------
  function must(cond, msg) { if (!cond) throw new Error(msg); }
  function fin(v) { return typeof v === 'number' && isFinite(v); }
  function clamp1(x) { return Math.max(-1, Math.min(1, x)); }
  function degT(x) { return plain(x, 6) + '°'; }

  function checkSide(v, name) { must(fin(v) && v > 0, 'ด้าน ' + name + ' ต้องเป็นตัวเลขที่มากกว่า 0'); }
  function checkAcute(v, name) { must(fin(v) && v > 0 && v < 90, 'มุม ' + name + ' ในสามเหลี่ยมมุมฉากต้องมากกว่า 0° และน้อยกว่า 90°'); }
  function checkAng(v, name) { must(fin(v) && v > 0 && v < 180, 'มุม ' + name + ' ต้องมากกว่า 0° และน้อยกว่า 180°'); }
  function numOrUndef(v) { return v === undefined || v === null || v === '' ? undefined : v; }

  /** ข้อผิดพลาดแยกชนิด: missing = กรอกไม่พอ · impossible = ค่าเป็นไปไม่ได้ · conflict = กรอกเกินแล้วขัดกัน (หน้าเว็บใช้แยกข้อความ) */
  function kindErr(kind, msg) { var e = new Error(msg); e.kind = kind; throw e; }
  /** ตรวจค่าที่กรอกเกิน: ด้านยอมคลาดได้ 0.5% (ปัดเศษ) มุมยอมคลาดได้ 0.1° · คืนรายการข้อความที่ขัดกัน */
  function extraConflicts(given, base, got, isAngle, fmt, name) {
    var bad = [], ok = [];
    given.forEach(function (k) {
      if (base.indexOf(k) >= 0) return;
      var want = got[k], typed = given.val[k];
      var tol = isAngle(k) ? 0.1 : Math.abs(want) * 0.005;
      if (!fin(want) || Math.abs(want - typed) > tol + 1e-12 * Math.abs(want)) bad.push('ได้' + name(k) + ' = ' + fmt(k, want) + ' แต่กรอกไว้ ' + fmt(k, typed, true));
      else ok.push(k);
    });
    return { bad: bad, ok: ok };
  }

  /** สามเหลี่ยมมุมฉาก มุมฉากอยู่ที่ C: a ตรงข้าม A, b ตรงข้าม B, c ด้านตรงข้ามมุมฉาก
   *  กรอก 2 ค่าขึ้นไป (มีด้านอย่างน้อย 1) · เกิน 2 ค่า: คำนวณจากคู่แรกที่ใช้ได้ แล้วตรวจว่าค่าที่เหลือตรงกัน ไม่ตรง = ไม่แสดงผล */
  function rightTriangle(g) {
    var keys = ['a', 'b', 'c', 'A', 'B'], given = [], k;
    given.val = {};
    for (var i = 0; i < keys.length; i++) {
      k = keys[i];
      var v = numOrUndef(g[k]);
      if (v !== undefined) { must(fin(v), 'อ่านค่าช่อง ' + k + ' เป็นตัวเลขไม่ได้'); given.push(k); given.val[k] = v; }
    }
    var isAng = function (x) { return x === 'A' || x === 'B'; };
    var sides = given.filter(function (x) { return !isAng(x); });
    if (given.length < 2) kindErr('missing', 'กรอกค่าที่รู้อย่างน้อย 2 ค่า (ด้านหรือมุม) ตอนนี้กรอกไว้ ' + given.length + ' ค่า');
    if (!sides.length) kindErr('missing', 'มีแต่มุม หาความยาวด้านไม่ได้ ต้องกรอกความยาวด้านอย่างน้อย 1 ด้าน');
    try {
      given.forEach(function (key) { if (isAng(key)) checkAcute(given.val[key], key); else checkSide(given.val[key], key); });
    } catch (e) { kindErr('impossible', e.message); }
    var q = function (x) { return plain(x, 4); };
    if (given.val.c !== undefined) {
      ['a', 'b'].forEach(function (s) {
        if (given.val[s] !== undefined && !(given.val.c > given.val[s]))
          kindErr('impossible', 'ด้าน c (ตรงข้ามมุมฉาก) ต้องยาวที่สุด แต่กรอก c = ' + q(given.val.c) + ' ไม่ยาวกว่า ' + s + ' = ' + q(given.val[s]));
      });
    }
    // มุม A + B ≠ 90° จับได้ในขั้นตรวจค่าที่กรอกเกิน (B คำนวณจาก A) พร้อมบอกว่าควรเป็นเท่าไร
    if (given.length === 2) return solveRight2(given.val);
    var order = ['ab', 'ac', 'bc', 'aA', 'aB', 'bA', 'bB', 'cA', 'cB'], pair = null;
    for (i = 0; i < order.length && !pair; i++) {
      if (given.indexOf(order[i].charAt(0)) >= 0 && given.indexOf(order[i].charAt(1)) >= 0) pair = order[i];
    }
    var pv = {}; pv[pair.charAt(0)] = given.val[pair.charAt(0)]; pv[pair.charAt(1)] = given.val[pair.charAt(1)];
    var r = solveRight2(pv);
    // ค่าที่ผู้ใช้กรอกแสดงละเอียด 10 หลัก (ไม่ปัด 89.9999 เป็น 90) ค่าที่คำนวณได้ปัด 4 หลัก
    var fmt = function (x, val, typed) { var s = plain(val, typed ? 10 : 4); return isAng(x) ? s + '°' : s; };
    var name = function (x) { return isAng(x) ? 'มุม ' + x : 'ด้าน ' + x; };
    var chk = extraConflicts(given, [pair.charAt(0), pair.charAt(1)], r, isAng, fmt, name);
    if (chk.bad.length) {
      kindErr('conflict', 'ค่าที่กรอกขัดกัน: จาก' + name(pair.charAt(0)) + ' = ' + fmt(pair.charAt(0), pv[pair.charAt(0)]) +
        ' และ' + name(pair.charAt(1)) + ' = ' + fmt(pair.charAt(1), pv[pair.charAt(1)]) + ' ' + chk.bad.join(' · ') +
        ' ลบค่าที่ไม่แน่ใจออก แล้วกดคำนวณใหม่');
    }
    r.steps.splice(r.steps.length - 1, 0, 'ตรวจค่าที่กรอกเกิน: ' + chk.ok.join(', ') + ' ตรงกับค่าที่คำนวณได้');
    return r;
  }

  /** แก้สามเหลี่ยมมุมฉากจาก 2 ค่าพอดี (ผ่านการตรวจใน rightTriangle แล้ว) */
  function solveRight2(g) {
    var given = ['a', 'b', 'c', 'A', 'B'].filter(function (x) { return g[x] !== undefined; });
    var hasA = given.indexOf('A') >= 0, hasB = given.indexOf('B') >= 0;
    var a, b, c, A, B, steps = [], p = function (x) { return plain(x, 6); };
    if (!hasA && !hasB) {
      var s = given.join('');
      if (s === 'ab') {
        a = g.a; b = g.b; c = Math.sqrt(a * a + b * b);
        steps.push('c = √(a² + b²) = √(' + p(a) + '² + ' + p(b) + '²) ' + eq(a * a + b * b) + ' √' + p(a * a + b * b) + ' ' + eq(c) + ' ' + p(c));
        A = deg(Math.atan(a / b));
        steps.push('A = tan⁻¹(a ÷ b) = tan⁻¹(' + p(a) + ' ÷ ' + p(b) + ') ' + eq(A) + ' ' + degT(A));
        B = 90 - A;
      } else if (s === 'ac') {
        a = g.a; c = g.c; must(c > a, 'ด้านตรงข้ามมุมฉาก c ต้องยาวกว่าด้าน a');
        b = Math.sqrt(c * c - a * a);
        steps.push('b = √(c² − a²) = √(' + p(c) + '² − ' + p(a) + '²) ' + eq(c * c - a * a) + ' √' + p(c * c - a * a) + ' ' + eq(b) + ' ' + p(b));
        A = deg(Math.asin(a / c));
        steps.push('A = sin⁻¹(a ÷ c) = sin⁻¹(' + p(a) + ' ÷ ' + p(c) + ') ' + eq(A) + ' ' + degT(A));
        B = 90 - A;
      } else {
        b = g.b; c = g.c; must(c > b, 'ด้านตรงข้ามมุมฉาก c ต้องยาวกว่าด้าน b');
        a = Math.sqrt(c * c - b * b);
        steps.push('a = √(c² − b²) = √(' + p(c) + '² − ' + p(b) + '²) ' + eq(c * c - b * b) + ' √' + p(c * c - b * b) + ' ' + eq(a) + ' ' + p(a));
        B = deg(Math.asin(b / c));
        steps.push('B = sin⁻¹(b ÷ c) = sin⁻¹(' + p(b) + ' ÷ ' + p(c) + ') ' + eq(B) + ' ' + degT(B));
        A = 90 - B;
      }
      if (s === 'ab' || s === 'ac') steps.push('B = 90° − A = 90° − ' + degT(A) + ' ' + eq(B) + ' ' + degT(B));
      else steps.push('A = 90° − B = 90° − ' + degT(B) + ' ' + eq(A) + ' ' + degT(A));
    } else {
      var side = given.filter(function (x) { return x !== 'A' && x !== 'B'; })[0];
      if (hasA) { A = g.A; B = 90 - A; steps.push('B = 90° − A = 90° − ' + degT(A) + ' ' + eq(B) + ' ' + degT(B)); }
      else { B = g.B; A = 90 - B; steps.push('A = 90° − B = 90° − ' + degT(B) + ' ' + eq(A) + ' ' + degT(A)); }
      var ra = rad(A);
      if (side === 'a') {
        a = g.a; b = a / Math.tan(ra); c = a / Math.sin(ra);
        steps.push('b = a ÷ tan A = ' + p(a) + ' ÷ tan ' + degT(A) + ' ' + eq(b) + ' ' + p(b));
        steps.push('c = a ÷ sin A = ' + p(a) + ' ÷ sin ' + degT(A) + ' ' + eq(c) + ' ' + p(c));
      } else if (side === 'b') {
        b = g.b; a = b * Math.tan(ra); c = b / Math.cos(ra);
        steps.push('a = b × tan A = ' + p(b) + ' × tan ' + degT(A) + ' ' + eq(a) + ' ' + p(a));
        steps.push('c = b ÷ cos A = ' + p(b) + ' ÷ cos ' + degT(A) + ' ' + eq(c) + ' ' + p(c));
      } else {
        c = g.c; a = c * Math.sin(ra); b = c * Math.cos(ra);
        steps.push('a = c × sin A = ' + p(c) + ' × sin ' + degT(A) + ' ' + eq(a) + ' ' + p(a));
        steps.push('b = c × cos A = ' + p(c) + ' × cos ' + degT(A) + ' ' + eq(b) + ' ' + p(b));
      }
    }
    var area = a * b / 2;
    steps.push('พื้นที่ = ½ × a × b = ½ × ' + p(a) + ' × ' + p(b) + ' ' + eq(area) + ' ' + p(area));
    var summary = 'ได้ a = ' + p(a) + ', b = ' + p(b) + ', c = ' + p(c) + ', A = ' + degT(A) + ', B = ' + degT(B);
    steps.push(summary);
    return { a: a, b: b, c: c, A: A, B: B, area: area, summary: summary, steps: steps,
      text: { a: p(a), b: p(b), c: p(c), A: degT(A), B: degT(B), area: p(area) } };
  }

  function finishTri(sol, steps) {
    var p = function (x) { return plain(x, 6); };
    var area = sol.a * sol.b * Math.sin(rad(sol.C)) / 2;
    sol.area = area;
    steps.push('พื้นที่ = ½ × a × b × sin C = ½ × ' + p(sol.a) + ' × ' + p(sol.b) + ' × sin ' + degT(sol.C) + ' ' + eq(area) + ' ' + p(area));
    sol.summary = 'ได้ a = ' + p(sol.a) + ', b = ' + p(sol.b) + ', c = ' + p(sol.c) + ', A = ' + degT(sol.A) + ', B = ' + degT(sol.B) + ', C = ' + degT(sol.C);
    steps.push(sol.summary);
    sol.steps = steps;
    sol.text = { a: p(sol.a), b: p(sol.b), c: p(sol.c), A: degT(sol.A), B: degT(sol.B), C: degT(sol.C), area: p(area) };
    return sol;
  }
  function angleSumStep(first, second, third, A1, A2, C) {
    return third + ' = 180° − ' + first + ' − ' + second + ' = 180° − ' + degT(A1) + ' − ' + degT(A2) + ' ' + eq(C) + ' ' + degT(C);
  }
  function cosAngleStep(name, o1, o2, opp, vo1, vo2, vopp, val) {
    var cs = clamp1((vo1 * vo1 + vo2 * vo2 - vopp * vopp) / (2 * vo1 * vo2));
    var ang = deg(Math.acos(cs));
    return name + ' = cos⁻¹((' + o1 + '² + ' + o2 + '² − ' + opp + '²) ÷ (2' + o1 + o2 + ')) = cos⁻¹((' + plain(vo1, 6) + '² + ' + plain(vo2, 6) + '² − ' + plain(vopp, 6) + '²) ÷ (2 × ' + plain(vo1, 6) + ' × ' + plain(vo2, 6) + ')) = cos⁻¹(' + plain(cs, 6) + ') ' + eq(ang) + ' ' + degT(ang);
  }

  /** สามเหลี่ยมทั่วไป mode: SSS SAS ASA AAS SSA (มุมเป็นองศา) */
  function triangle(mode, v) {
    var p = function (x) { return plain(x, 6); }, steps, sol, A, B, C, a, b, c;
    if (mode === 'SSS') {
      a = v.a; b = v.b; c = v.c;
      checkSide(a, 'a'); checkSide(b, 'b'); checkSide(c, 'c');
      must(a + b > c && a + c > b && b + c > a, 'ด้านทั้งสามไม่ประกอบเป็นสามเหลี่ยม ผลบวกของสองด้านต้องมากกว่าด้านที่เหลือ');
      A = deg(Math.acos(clamp1((b * b + c * c - a * a) / (2 * b * c))));
      B = deg(Math.acos(clamp1((a * a + c * c - b * b) / (2 * a * c))));
      C = 180 - A - B;
      steps = ['ตรวจว่าเป็นสามเหลี่ยม: a + b = ' + p(a + b) + ' > c, a + c = ' + p(a + c) + ' > b, b + c = ' + p(b + c) + ' > a ผ่านทั้งสามข้อ',
        cosAngleStep('A', 'b', 'c', 'a', b, c, a), cosAngleStep('B', 'a', 'c', 'b', a, c, b), angleSumStep('A', 'B', 'C', A, B, C)];
      return { count: 1, solutions: [finishTri({ a: a, b: b, c: c, A: A, B: B, C: C }, steps)] };
    }
    if (mode === 'SAS') {
      a = v.a; b = v.b; C = v.C;
      checkSide(a, 'a'); checkSide(b, 'b'); checkAng(C, 'C');
      var c2 = a * a + b * b - 2 * a * b * Math.cos(rad(C));
      c = Math.sqrt(c2);
      steps = ['c = √(a² + b² − 2ab cos C) = √(' + p(a) + '² + ' + p(b) + '² − 2 × ' + p(a) + ' × ' + p(b) + ' × cos ' + degT(C) + ') ' + eq(c2) + ' √' + p(c2) + ' ' + eq(c) + ' ' + p(c)];
      A = deg(Math.acos(clamp1((b * b + c * c - a * a) / (2 * b * c))));
      steps.push(cosAngleStep('A', 'b', 'c', 'a', b, c, a));
      B = 180 - A - C;
      steps.push(angleSumStep('A', 'C', 'B', A, C, B));
      return { count: 1, solutions: [finishTri({ a: a, b: b, c: c, A: A, B: B, C: C }, steps)] };
    }
    if (mode === 'ASA' || mode === 'AAS') {
      A = v.A; B = v.B; checkAng(A, 'A'); checkAng(B, 'B');
      must(A + B < 180, 'มุม A กับ B รวมกันต้องน้อยกว่า 180°');
      C = 180 - A - B;
      steps = [angleSumStep('A', 'B', 'C', A, B, C)];
      if (mode === 'ASA') {
        c = v.c; checkSide(c, 'c');
        a = c * Math.sin(rad(A)) / Math.sin(rad(C)); b = c * Math.sin(rad(B)) / Math.sin(rad(C));
        steps.push('a = c × sin A ÷ sin C = ' + p(c) + ' × sin ' + degT(A) + ' ÷ sin ' + degT(C) + ' ' + eq(a) + ' ' + p(a));
        steps.push('b = c × sin B ÷ sin C = ' + p(c) + ' × sin ' + degT(B) + ' ÷ sin ' + degT(C) + ' ' + eq(b) + ' ' + p(b));
      } else {
        a = v.a; checkSide(a, 'a');
        b = a * Math.sin(rad(B)) / Math.sin(rad(A)); c = a * Math.sin(rad(C)) / Math.sin(rad(A));
        steps.push('b = a × sin B ÷ sin A = ' + p(a) + ' × sin ' + degT(B) + ' ÷ sin ' + degT(A) + ' ' + eq(b) + ' ' + p(b));
        steps.push('c = a × sin C ÷ sin A = ' + p(a) + ' × sin ' + degT(C) + ' ÷ sin ' + degT(A) + ' ' + eq(c) + ' ' + p(c));
      }
      return { count: 1, solutions: [finishTri({ a: a, b: b, c: c, A: A, B: B, C: C }, steps)] };
    }
    if (mode === 'SSA') {
      a = v.a; b = v.b; A = v.A;
      checkSide(a, 'a'); checkSide(b, 'b'); checkAng(A, 'A');
      var sinB = b * Math.sin(rad(A)) / a;
      var head = 'sin B = b × sin A ÷ a = ' + p(b) + ' × sin ' + degT(A) + ' ÷ ' + p(a) + ' ' + eq(sinB) + ' ' + p(sinB);
      if (sinB > 1 + 1e-9) {
        return { count: 0, solutions: [], message: 'ไม่มีสามเหลี่ยมที่ตรงเงื่อนไข เพราะ sin B มากกว่า 1',
          steps: [head, 'sin B = ' + p(sinB) + ' มากกว่า 1 ซึ่งเป็นไปไม่ได้ จึงไม่มีสามเหลี่ยมที่ตรงเงื่อนไข'] };
      }
      var cand = [], B1;
      if (Math.abs(sinB - 1) <= 1e-9) B1 = 90; else B1 = deg(Math.asin(sinB));
      var pairs = [B1];
      if (Math.abs(B1 - 90) > 1e-7) pairs.push(180 - B1);
      pairs.forEach(function (Bv) { if (A + Bv < 180 - 1e-9) cand.push(Bv); });
      if (!cand.length) {
        return { count: 0, solutions: [], message: 'ไม่มีสามเหลี่ยมที่ตรงเงื่อนไข เพราะมุม A กับ B รวมกันถึง 180° หรือมากกว่า',
          steps: [head, 'B = sin⁻¹(' + p(sinB) + ') ' + eq(B1) + ' ' + degT(B1), 'มุมที่เป็นไปได้ทุกค่าทำให้ A + B ถึง 180° หรือมากกว่า จึงไม่มีสามเหลี่ยมที่ตรงเงื่อนไข'] };
      }
      var out = [];
      cand.forEach(function (Bv, idx) {
        var st = [head];
        if (idx === 0) st.push('B = sin⁻¹(' + p(sinB) + ') ' + eq(Bv) + ' ' + degT(Bv));
        else st.push('มุม B อีกค่า = 180° − ' + degT(B1) + ' ' + eq(Bv) + ' ' + degT(Bv) + ' (sin ของ B และ 180° − B เท่ากัน) และ A + B = ' + p(A + Bv) + '° น้อยกว่า 180° จึงใช้ได้');
        var Cv = 180 - A - Bv, cv = a * Math.sin(rad(Cv)) / Math.sin(rad(A));
        st.push(angleSumStep('A', 'B', 'C', A, Bv, Cv));
        st.push('c = a × sin C ÷ sin A = ' + p(a) + ' × sin ' + degT(Cv) + ' ÷ sin ' + degT(A) + ' ' + eq(cv) + ' ' + p(cv));
        out.push(finishTri({ a: a, b: b, c: cv, A: A, B: Bv, C: Cv }, st));
      });
      return { count: out.length, solutions: out };
    }
    throw new Error('ไม่รู้จักชนิดของโจทย์สามเหลี่ยม');
  }

  // ค่าแม่นตรงของมุมอ้างอิง 0 30 45 60 90
  var REF = [0, 30, 45, 60, 90];
  var SIN_EXACT = { 0: '0', 30: '1/2', 45: '√2/2', 60: '√3/2', 90: '1' };
  var COS_EXACT = { 0: '1', 30: '√3/2', 45: '√2/2', 60: '1/2', 90: '0' };
  var TAN_EXACT = { 0: '0', 30: '√3/3', 45: '1', 60: '√3', 90: null };
  var SIN_NUM = { 0: 0, 30: 0.5, 45: Math.SQRT1_2, 60: Math.sqrt(3) / 2, 90: 1 };
  var COS_NUM = { 0: 1, 30: Math.sqrt(3) / 2, 45: Math.SQRT1_2, 60: 0.5, 90: 0 };
  var TAN_NUM = { 0: 0, 30: Math.sqrt(3) / 3, 45: 1, 60: Math.sqrt(3), 90: null };

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  /** อ่านมุม: หน่วยองศา หรือเรเดียน (ตัวเลข หรือรูป π เช่น pi/6, 2pi/3, π) */
  function parseAngle(text, unit) {
    var s = String(text == null ? '' : text).trim().replace(/,/g, '').replace(/−/g, '-').replace(/π/g, 'pi').replace(/\s+/g, '').toLowerCase();
    must(s !== '', 'กรุณากรอกมุม');
    if (unit === 'deg') {
      must(/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s), 'อ่านค่ามุมเป็นตัวเลขไม่ได้');
      var d = Number(s); return { deg: d, rad: rad(d), input: d };
    }
    var m = s.match(/^([-+]?)(\d+\.?\d*|\.\d+)?\*?pi(?:\/(\d+\.?\d*|\.\d+))?$/);
    if (m) {
      var coef = (m[2] === undefined ? 1 : Number(m[2])) * (m[1] === '-' ? -1 : 1), den = m[3] === undefined ? 1 : Number(m[3]);
      must(den !== 0, 'ตัวหารเป็น 0 ไม่ได้');
      var dg = coef * 180 / den;
      return { deg: dg, rad: coef * PI / den, input: dg };
    }
    must(/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s), 'อ่านค่ามุมเป็นตัวเลขหรือรูป π เช่น pi/6 ไม่ได้');
    var r = Number(s); return { deg: deg(r), rad: r, input: r };
  }
  function radText(dg) {
    var n = Math.round(dg);
    if (Math.abs(dg - n) < 1e-9) {
      if (n === 0) return '0';
      var g = gcd(n, 180), num_ = n / g, den = 180 / g, sgn = num_ < 0 ? MINUS : '', an = Math.abs(num_);
      return sgn + (an === 1 ? '' : String(an)) + 'π' + (den === 1 ? '' : '/' + den);
    }
    return plain(rad(dg), 6);
  }
  function valText(exact, dec, irrational) { return exact === null ? dec : (exact === dec ? exact : exact + ' ' + (irrational ? '≈' : '=') + ' ' + dec); }

  /** ค่า sin cos tan ของมุม (unit 'deg' หรือ 'rad') */
  function trigValues(text, unit) {
    var an = parseAngle(text, unit), dg = an.deg, steps = [], r;
    must(fin(dg) && Math.abs(dg) < 1e9, 'มุมใหญ่เกินไป');
    var inText = plain(an.input, 6);
    if (unit === 'rad') {
      steps.push('แปลงเรเดียนเป็นองศา: ' + String(text).trim().replace(/pi/gi, 'π') + ' rad × 180° ÷ π ' + eq(dg) + ' ' + degT(dg));
    }
    var nInt = Math.round(dg), isInt = Math.abs(dg - nInt) < 1e-9, special = false, n = 0, ref = 0, sS = 1, cS = 1;
    if (isInt) {
      n = ((nInt % 360) + 360) % 360;
      ref = n <= 90 ? n : n <= 180 ? 180 - n : n <= 270 ? n - 180 : 360 - n;
      special = REF.indexOf(ref) >= 0;
      sS = n < 180 ? 1 : -1; cS = (n < 90 || n > 270) ? 1 : -1;
    }
    var res = {};
    if (special) {
      if (nInt !== n) steps.push('ปรับมุมให้อยู่ในช่วง 0° ถึง 360°: ' + degT(dg) + (nInt < 0 ? ' + ' : ' − ') + (Math.abs((nInt - n) / 360)) + ' × 360° = ' + n + '°');
      var quad = n % 90 === 0 ? 'อยู่บนแกน' : (n < 90 ? 'อยู่ในจตุภาคที่ 1' : n < 180 ? 'อยู่ในจตุภาคที่ 2' : n < 270 ? 'อยู่ในจตุภาคที่ 3' : 'อยู่ในจตุภาคที่ 4');
      steps.push('มุม ' + n + '° ' + quad + ' มุมอ้างอิง = ' + (n <= 90 ? n + '°' : n <= 180 ? '180° − ' + n + '° = ' + ref + '°' : n <= 270 ? n + '° − 180° = ' + ref + '°' : '360° − ' + n + '° = ' + ref + '°'));
      var neg = function (ex) { return ex === '0' ? ex : MINUS + ex; };
      var sinN = sS * SIN_NUM[ref], cosN = cS * COS_NUM[ref];
      var sinE = sS < 0 ? neg(SIN_EXACT[ref]) : SIN_EXACT[ref], cosE = cS < 0 ? neg(COS_EXACT[ref]) : COS_EXACT[ref];
      var tanU = ref === 90, tanN = null, tanE = null;
      if (!tanU) { tanN = sS * cS * TAN_NUM[ref]; tanE = sS * cS < 0 ? neg(TAN_EXACT[ref]) : TAN_EXACT[ref]; }
      var decs = function (x) { return plain(Math.abs(x) < 5e-7 ? 0 : x, 6); };
      var irr = function (e) { return e.indexOf('√') >= 0; };
      res.sin = { value: sinN, exact: sinE, dec: decs(sinN), text: valText(sinE, decs(sinN), irr(sinE)) };
      res.cos = { value: cosN, exact: cosE, dec: decs(cosN), text: valText(cosE, decs(cosN), irr(cosE)) };
      res.tan = tanU ? { value: null, exact: null, dec: null, undefinedTan: true, text: 'ไม่นิยาม' }
        : { value: tanN, exact: tanE, dec: decs(tanN), text: valText(tanE, decs(tanN), irr(tanE)) };
      // มุมในจตุภาคที่ 1 ไม่ต้องแสดงมุมอ้างอิง (เลี่ยง sin 45° = + sin 45°)
      var viaRef = function (f, s) { return f + ' ' + n + '° = ' + (n === ref ? '' : (s < 0 ? MINUS : '') + f + ' ' + ref + '° = '); };
      steps.push(viaRef('sin', sS) + res.sin.text);
      steps.push(viaRef('cos', cS) + res.cos.text);
      steps.push(tanU ? 'tan ' + n + '° = sin ÷ cos และ cos ' + n + '° = 0 จึงหารด้วยศูนย์ไม่ได้ tan ไม่นิยาม' : 'tan ' + n + '° = sin ÷ cos = ' + res.tan.text);
    } else {
      r = rad(dg);
      steps.push('แปลงองศาเป็นเรเดียน: ' + degT(dg) + ' × π ÷ 180 ' + eq(r) + ' ' + plain(r, 6) + ' rad');
      var sv = Math.sin(r), cv = Math.cos(r);
      var clean = function (x) { return Math.abs(x) < 1e-12 ? 0 : x; };
      sv = clean(sv); cv = clean(cv);
      var tU = Math.abs(cv) < 1e-12, tv = tU ? null : sv / cv;
      res.sin = { value: sv, exact: null, dec: plain(sv, 6), text: plain(sv, 6) };
      res.cos = { value: cv, exact: null, dec: plain(cv, 6), text: plain(cv, 6) };
      res.tan = tU ? { value: null, exact: null, dec: null, undefinedTan: true, text: 'ไม่นิยาม' } : { value: tv, exact: null, dec: plain(tv, 6), text: plain(tv, 6) };
      steps.push('sin ' + plain(r, 6) + ' ' + eq(sv) + ' ' + res.sin.text);
      steps.push('cos ' + plain(r, 6) + ' ' + eq(cv) + ' ' + res.cos.text);
      steps.push(tU ? 'cos เท่ากับ 0 จึงหาร sin ด้วย cos ไม่ได้ tan ไม่นิยาม' : 'tan = sin ÷ cos = ' + res.sin.text + ' ÷ ' + res.cos.text + ' ' + eq(tv) + ' ' + res.tan.text);
    }
    res.summary = 'ได้ sin = ' + res.sin.text + ', cos = ' + res.cos.text + ', tan = ' + res.tan.text;
    steps.push(res.summary);
    res.deg = dg; res.degText = degT(dg); res.radText = radText(dg); res.special = special; res.inputText = inText; res.steps = steps;
    return res;
  }

  // ---------------- ตัวเก็บประจุ ----------------
  var CAP_UNITS = [['F', 1e0], ['mF', 1e-3], ['µF', 1e-6], ['nF', 1e-9], ['pF', 1e-12]];
  var CAP_SCALES_PF = [[1e12, 'F'], [1e9, 'mF'], [1e6, 'µF'], [1e3, 'nF'], [1, 'pF']];
  var CAP_TOL = {
    B: { abs: 0.1, label: '±0.1 pF' }, C: { abs: 0.25, label: '±0.25 pF' }, D: { abs: 0.5, label: '±0.5 pF' },
    F: { pct: 1, label: '±1%' }, G: { pct: 2, label: '±2%' }, J: { pct: 5, label: '±5%' }, K: { pct: 10, label: '±10%' },
    M: { pct: 20, label: '±20%' }, Z: { plus: 80, minus: 20, label: '+80% / −20%' }
  };
  function capScale(unit) {
    for (var i = 0; i < CAP_UNITS.length; i++) if (CAP_UNITS[i][0] === unit) return CAP_UNITS[i][1];
    throw new Error('ไม่รู้จักหน่วย ' + unit);
  }
  function toPf(value, unit) { return Number((value * capScale(unit) / 1e-12).toPrecision(12)); }
  function capText(pf, sig) { return eng(pf, CAP_SCALES_PF, sig || 6).text; }

  /** อ่านรหัสตัวเก็บประจุ 3 หลัก (+ตัวอักษรค่าคลาดเคลื่อน) เช่น 104, 473J */
  function decodeCap(code) {
    var s = String(code == null ? '' : code).trim().toUpperCase().replace(/\s+/g, '');
    var m = s.match(/^(\d)(\d)(\d)([A-Z])?$/);
    must(m, 'ใส่รหัสตัวเลข 3 หลัก เช่น 104 หรือ 473J (ตัวอักษรท้ายสุดคือค่าคลาดเคลื่อน)');
    var d12 = Number(m[1] + m[2]), mc = Number(m[3]), letter = m[4];
    must(d12 > 0, 'เลข 2 หลักแรกเป็น 00 ไม่ได้');
    var mult = mc <= 7 ? Math.pow(10, mc) : mc === 8 ? 0.01 : 0.1;
    var pf = Number((d12 * mult).toPrecision(12));
    var tol = null;
    if (letter) { tol = CAP_TOL[letter]; must(tol, 'ไม่รู้จักตัวอักษรค่าคลาดเคลื่อน ' + letter + ' (รองรับ B C D F G J K M Z)'); }
    var nf = pf / 1e3, uf = pf / 1e6;
    var multText = mc <= 7 ? '10' + supText(mc) : (mc === 8 ? '0.01' : '0.1');
    var steps = ['รหัส ' + m[1] + m[2] + m[3] + ' เลข 2 หลักแรกคือ ' + d12 + ' หลักที่ 3 คือ ' + mc + (mc <= 7 ? ' แปลว่าคูณด้วย ' + multText : mc === 8 ? ' เป็นรหัสพิเศษ แปลว่าคูณด้วย 0.01' : ' เป็นรหัสพิเศษ แปลว่าคูณด้วย 0.1'),
      'ค่า = ' + d12 + ' × ' + multText + ' = ' + plain(pf, 6) + ' pF',
      plain(pf, 6) + ' pF ÷ 1,000 = ' + plain(nf, 6) + ' nF',
      plain(nf, 6) + ' nF ÷ 1,000 = ' + plain(uf, 6) + ' µF'];
    var res = { pf: pf, nf: nf, uf: uf, letter: letter || null, text: { pf: plain(pf, 6) + ' pF', nf: plain(nf, 6) + ' nF', uf: plain(uf, 6) + ' µF' }, best: capText(pf, 6) };
    if (tol) {
      var lo, hi;
      if (tol.abs !== undefined) { lo = pf - tol.abs; hi = pf + tol.abs; }
      else if (tol.pct !== undefined) { lo = pf * (1 - tol.pct / 100); hi = pf * (1 + tol.pct / 100); }
      else { lo = pf * (1 - tol.minus / 100); hi = pf * (1 + tol.plus / 100); }
      lo = Number(lo.toPrecision(12)); hi = Number(hi.toPrecision(12));
      res.tol = { label: tol.label, min: capText(lo, 6), max: capText(hi, 6) };
      steps.push('ตัวอักษร ' + letter + ' คือค่าคลาดเคลื่อน ' + tol.label + ' ค่าจริงอยู่ระหว่าง ' + res.tol.min + ' ถึง ' + res.tol.max);
    }
    res.steps = steps;
    return res;
  }
  /** แปลงหน่วยความจุ value unit → pF nF µF (และหน่วยอื่น) */
  function convertCap(value, unit) {
    must(fin(value) && value >= 0, 'ค่าความจุต้องเป็นตัวเลขที่ไม่ติดลบ');
    var pf = toPf(value, unit), targets = ['pF', 'nF', 'µF'], steps = [], res = { pf: pf, text: {} };
    targets.forEach(function (t) {
      var v = Number((value * capScale(unit) / capScale(t)).toPrecision(12));
      res.text[t] = plain(v, 6) + ' ' + t;
      if (t === unit) return;
      var k = Math.round(Math.log(capScale(unit) / capScale(t)) / Math.LN10);
      var how = k > 0 ? '× ' + plain(Math.pow(10, k), 6) : '÷ ' + plain(Math.pow(10, -k), 6);
      steps.push(plain(value, 6) + ' ' + unit + ' ' + how + ' = ' + res.text[t]);
    });
    if (!steps.length) steps.push('หน่วยเดียวกันอยู่แล้ว ' + res.text[unit]);
    res.steps = steps;
    return res;
  }
  /** ต่ออนุกรม/ขนาน: list = [{value, unit}] 2-6 ตัว */
  function combineCap(mode, list) {
    must(list.length >= 2 && list.length <= 6, 'ใส่ตัวเก็บประจุ 2 ถึง 6 ตัว');
    var pfs = list.map(function (x) { must(fin(x.value) && x.value > 0, 'ความจุของแต่ละตัวต้องมากกว่า 0'); return toPf(x.value, x.unit); });
    var minIdx = 0; pfs.forEach(function (v, i) { if (v < pfs[minIdx]) minIdx = i; });
    var u = list[minIdx].unit, us = capScale(u) / 1e-12;
    var vals = pfs.map(function (v) { return Number((v / us).toPrecision(12)); });
    var steps = [];
    if (list.some(function (x) { return x.unit !== u; })) {
      steps.push('แปลงให้เป็นหน่วยเดียวกัน (' + u + '): ' + list.map(function (x, i) { return plain(x.value, 6) + ' ' + x.unit + ' = ' + plain(vals[i], 6) + ' ' + u; }).join(', '));
    }
    var total, tUnit;
    if (mode === 'parallel') {
      var sum = vals.reduce(function (a, b) { return a + b; }, 0);
      total = sum;
      steps.push('C = ' + vals.map(function (_, i) { return 'C' + subText(i + 1); }).join(' + ') + ' = ' + vals.map(function (x) { return plain(x, 6); }).join(' + ') + ' ' + eq(sum) + ' ' + plain(sum, 6) + ' ' + u);
    } else {
      var inv = vals.reduce(function (a, b) { return a + 1 / b; }, 0);
      total = 1 / inv;
      steps.push('1/C = ' + vals.map(function (_, i) { return '1/C' + subText(i + 1); }).join(' + ') + ' = ' + vals.map(function (x) { return '1/' + plain(x, 6); }).join(' + ') + ' ' + eq(inv, 5) + ' ' + plain(inv, 5));
      steps.push('C = 1 ÷ ' + plain(inv, 5) + ' ' + eq(total, 4) + ' ' + plain(total, 4) + ' ' + u);
    }
    var totalPf = total * us;
    var best = eng(totalPf, CAP_SCALES_PF, 4);
    tUnit = best.text;
    steps.push('ความจุรวม ' + eq(totalPf, 4) + ' ' + tUnit);
    return { pf: totalPf, text: tUnit, mode: mode, unit: u, steps: steps };
  }

  // ---------------- วงจรอนุกรม-ขนาน ----------------
  var R_SCALES = [[1e9, 'GΩ'], [1e6, 'MΩ'], [1e3, 'kΩ'], [1, 'Ω'], [1e-3, 'mΩ']];
  var I_SCALES = [[1, 'A'], [1e-3, 'mA'], [1e-6, 'µA'], [1e-9, 'nA']];
  var V_SCALES = [[1, 'V'], [1e-3, 'mV'], [1e-6, 'µV'], [1e-9, 'nV']];
  var P_SCALES = [[1, 'W'], [1e-3, 'mW'], [1e-6, 'µW'], [1e-9, 'nW']];
  function toOhms(value, unit) {
    var f = { 'Ω': 1, 'kΩ': 1e3, 'MΩ': 1e6 }[unit];
    must(f, 'ไม่รู้จักหน่วยความต้านทาน');
    return Number((value * f).toPrecision(12));
  }
  /** mode 'series'|'parallel', ohms = [R...] (2-6 ตัว หน่วย Ω), volts = แหล่งจ่าย (ติดลบได้ = กลับขั้ว) */
  function circuit(mode, ohms, volts) {
    must(mode === 'series' || mode === 'parallel', 'เลือกการต่อแบบอนุกรมหรือขนาน');
    must(ohms.length >= 2 && ohms.length <= 6, 'ใส่ตัวต้านทาน 2 ถึง 6 ตัว');
    ohms.forEach(function (r, i) { must(fin(r) && r > 0, 'ความต้านทาน R' + subText(i + 1) + ' ต้องมากกว่า 0'); });
    must(fin(volts), 'กรุณากรอกแรงดันของแหล่งจ่ายเป็นตัวเลข');
    var n = ohms.length, p6 = function (x) { return plain(x, 6); }, p4 = function (x) { return plain(x, 4); };
    var par = function (x) { return x < 0 ? '(' + plain(x, 4) + ')' : plain(x, 4); };
    var names = ohms.map(function (_, i) { return 'R' + subText(i + 1); });
    var steps = [], rows = [], Rt, It, i;
    var R = function (x) { return resText(x, R_SCALES, 'Ω'); }, I = function (x) { return resText(x, I_SCALES, 'A'); },
      V = function (x) { return resText(x, V_SCALES, 'V'); }, P = function (x) { return resText(x, P_SCALES, 'W'); };
    if (mode === 'series') {
      Rt = ohms.reduce(function (a, b) { return a + b; }, 0);
      It = volts / Rt;
      steps.push('R = ' + names.join(' + ') + ' = ' + ohms.map(p6).join(' + ') + ' ' + R(Rt));
      steps.push('กระแสรวม I = V ÷ R = ' + p6(volts) + ' ÷ ' + p6(Rt) + ' ' + I(It) + ' (ต่ออนุกรม กระแสเท่ากันทุกตัว)');
      for (i = 0; i < n; i++) {
        var vi = It * ohms[i], pi = vi * It;
        rows.push({ R: ohms[i], V: vi, I: It, P: pi });
        steps.push('V' + subText(i + 1) + ' = I × ' + names[i] + ' = ' + par(It) + ' × ' + p6(ohms[i]) + ' ' + V(vi) + ' · P' + subText(i + 1) + ' = V' + subText(i + 1) + ' × I ' + P(pi));
      }
    } else {
      var inv = ohms.reduce(function (a, b) { return a + 1 / b; }, 0);
      Rt = 1 / inv;
      steps.push('1/R = ' + names.map(function (nm) { return '1/' + nm; }).join(' + ') + ' = ' + ohms.map(function (r) { return '1/' + p6(r); }).join(' + ') + ' ' + eq(inv, 4) + ' ' + p4(inv));
      steps.push('R = 1 ÷ ' + p4(inv) + ' ' + R(Rt));
      It = 0;
      for (i = 0; i < n; i++) {
        var ii = volts / ohms[i], pp = volts * ii;
        It += ii;
        rows.push({ R: ohms[i], V: volts, I: ii, P: pp });
        steps.push('I' + subText(i + 1) + ' = V ÷ ' + names[i] + ' = ' + p6(volts) + ' ÷ ' + p6(ohms[i]) + ' ' + I(ii) + ' · P' + subText(i + 1) + ' = V × I' + subText(i + 1) + ' ' + P(pp) + ' (ต่อขนาน แรงดันตกคร่อมทุกตัวเท่ากับแหล่งจ่าย)');
      }
      steps.push('กระแสรวม I = ' + rows.map(function (_, k) { return 'I' + subText(k + 1); }).join(' + ') + ' ' + I(It));
    }
    var Pt = volts * It;
    steps.push('กำลังไฟรวม P = V × I = ' + p6(volts) + ' × ' + par(It) + ' ' + P(Pt));
    var tx = function (x, sc) { return eng(x, sc, 4).text; };
    return {
      mode: mode, n: n, rows: rows,
      total: { R: Rt, I: It, P: Pt, V: volts, text: { R: tx(Rt, R_SCALES), I: tx(It, I_SCALES), P: tx(Pt, P_SCALES), V: tx(volts, V_SCALES) } },
      rowText: rows.map(function (r) { return { R: tx(r.R, R_SCALES), V: tx(r.V, V_SCALES), I: tx(r.I, I_SCALES), P: tx(r.P, P_SCALES) }; }),
      steps: steps
    };
  }

  return {
    plain: plain, eq: eq, num: num, eng: eng,
    ELEMENTS: ELEMENTS, PERIOD_LEN: PERIOD_LEN, GROUP_AB: GROUP_AB, CATEGORY_CODES: CATEGORY_CODES, CATEGORIES: CATEGORIES, CATEGORY_ORDER: CATEGORY_ORDER, NO_DATA: NO_DATA, orbitals: orbitals, shells: shells, fullConfig: fullConfig, details: details, pubchemRow: pubchemRow, STATE_TH: STATE_TH, EV_TO_KJ: EV_TO_KJ, placeOf: placeOf, element: element, findElement: findElement, layout: layout,
    rightTriangle: rightTriangle, triangle: triangle, parseAngle: parseAngle, trigValues: trigValues, radText: radText,
    REF: REF, SIN_EXACT: SIN_EXACT, COS_EXACT: COS_EXACT, TAN_EXACT: TAN_EXACT,
    CAP_TOL: CAP_TOL, CAP_UNITS: CAP_UNITS, decodeCap: decodeCap, convertCap: convertCap, combineCap: combineCap, toPf: toPf, capText: capText,
    toOhms: toOhms, circuit: circuit
  };
});
