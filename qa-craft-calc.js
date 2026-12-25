// ตัวตรวจเครื่องคิดเลข 3 หน้าให้เหมือนแอป (25 Dec 2026): engine JS เทียบผลอ้างอิงจากโค้ด Dart ของแอป + ลำดับปุ่มของ 3 หน้า
// data/craft-refs.json = สำเนา W/refs.json (474 กรณี สร้างจาก engine จริงของแอปด้วย dart; ห้ามแก้ให้เข้ากับผล)
// รัน: node qa-craft-calc.js (exit 1 = ล้ม)
const fs = require('fs'), path = require('path'), assert = require('assert');
const E = require('./craft-engine.js');
let fails = 0, total = 0;
const ok = (name, fn) => { total++; try { fn(); console.log('PASS ' + name); } catch (e) { fails++; console.log('FAIL ' + name + '\n  ' + String(e.message).split('\n').slice(0, 12).join('\n  ')); } };

ok('engine JS ตรงกับผลจากโค้ดแอปทุกกรณี (กดทีละปุ่ม: จอโจทย์ ผล ข้อความผิดพลาด)', () => {
  const refs = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'craft-refs.json'), 'utf8'));
  assert.ok(refs.length >= 200, 'กรณี ' + refs.length);
  assert.deepStrictEqual([...new Set(refs.map(r => r.page))].sort(), ['daily', 'math', 'sci']);
  const bad = [];
  for (const r of refs) {
    const p = E.newPage(r.page);
    r.keys.forEach(k => p.press(k));
    const s = p.snap();
    if (s.expression !== r.expression || s.result !== r.result || s.error !== r.error) bad.push(r.id + ' ' + r.keys.join(' ') + ' => ' + JSON.stringify([s.expression, s.result, s.error]) + ' ต้องเป็น ' + JSON.stringify([r.expression, r.result, r.error]));
    if (r.state) assert.deepStrictEqual(Object.keys(r.state).sort(), ['drg', 'fmt', 'hyp', 'mem', 'shift']);
    if (r.state && JSON.stringify(s.state) !== JSON.stringify(r.state)) bad.push(r.id + ' state ' + JSON.stringify(s.state) + ' ต้องเป็น ' + JSON.stringify(r.state));
  }
  assert.strictEqual(bad.length, 0, bad.length + ' กรณีไม่ตรง:\n' + bad.slice(0, 8).join('\n'));
});

ok('กรณีที่คำสั่งระบุอยู่ในชุดเทียบ (5×−2, 2^−1, 50+10%, 0.1+0.2−0.3, sin30 DEG/RAD, nPr, sinh, 1÷0)', () => {
  const refs = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'craft-refs.json'), 'utf8'));
  const tags = new Set(refs.flatMap(r => r.tags || []));
  for (const t of ['5×−2', '2^−1', '50+10%', '0.1+0.2−0.3', 'sin30-deg', 'sin30-rad', 'npr', 'sinh', '1÷0']) assert.ok(tags.has(t), 'ขาดกรณี ' + t);
  // ค่าที่รู้ล่วงหน้า (คิดมือ): 5×−2 = −10 · 50+10% = 55 (Daily) · 0.1+0.2−0.3 = 0 · sin(30°) = 0.5
  const d = E.newPage('daily'); ['d5', 'mul', 'sub', 'd2', 'equals'].forEach(k => d.press(k)); assert.strictEqual(d.snap().result, '−10');
  const p = E.newPage('daily'); ['d5', 'd0', 'add', 'd1', 'd0', 'percent'].forEach(k => p.press(k)); assert.strictEqual(p.snap().result, '55');
  const z = E.newPage('daily'); ['d1', 'div', 'd0', 'equals'].forEach(k => z.press(k)); assert.strictEqual(z.snap().error, 'ไม่สามารถหารด้วยศูนย์ได้');
  const s = E.newPage('sci'); ['sin', '3', '0', 'eq'].forEach(k => s.press(k)); assert.strictEqual(s.snap().result, '0.5'); assert.strictEqual(s.snap().state.drg, 'DEG');
});

const ORDER = {
  '': ['back', 'clear', 'paren', 'percent', 'div', 'd7', 'd8', 'd9', 'mul', 'd4', 'd5', 'd6', 'sub', 'd1', 'd2', 'd3', 'add', 'sign', 'd0', 'dot', 'equals'],
  'แอป': ['back', 'sqrt', 'cbrt', 'square', 'power', 'reciprocal', 'pi', 'factorial', 'npr', 'ncr', 'abs', 'mod', 'ans',
    'clear', 'paren', 'percent', 'div', 'd7', 'd8', 'd9', 'mul', 'd4', 'd5', 'd6', 'sub', 'd1', 'd2', 'd3', 'add', 'sign', 'd0', 'dot', 'equals'],
  'เครื่องคิดเลขวิทยาศาสตร์': ['shift', 'hyp', 'drg', 'fmt', 'ans', 'sin', 'cos', 'tan', 'log', 'ln', 'sq', 'pow', 'sqrt', 'fact', 'inv',
    'lp', 'rp', 'pi', 'ee', 'exp', 'mc', 'mr', 'mp', 'mm', 'pct', '7', '8', '9', 'div', '4', '5', '6', 'mul', '1', '2', '3', 'sub', '0', '.', 'neg', 'add', 'ac', 'del', 'eq'],
};
const LABELS = {  // ป้ายปุ่มตามลำดับเดียวกับ ORDER (ที่ไม่ใช่ปุ่มไอคอน)
  '': ['AC', '( )', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '+/−', '0', '.', '='],
  'แอป': ['√', '∛', 'x²', 'xʸ', '1/x', 'π', 'n!', 'nPr', 'nCr', '|x|', 'mod', 'Ans', 'AC', '( )', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '+/−', '0', '.', '='],
  'เครื่องคิดเลขวิทยาศาสตร์': ['2nd', 'hyp', 'DEG', 'NORM', 'Ans', 'sin', 'cos', 'tan', 'log', 'ln', 'x²', 'xʸ', '√', 'n!', '1/x', '(', ')', 'π', 'e', 'EXP', 'MC', 'MR', 'M+', 'M−', '%', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '±', '+', 'AC', '⌫', '='],
};
for (const dir of ['dist-live', 'dist-preview']) {
  for (const slug of Object.keys(ORDER)) {
    ok(dir + '/' + (slug || 'หน้าแรก') + ': ลำดับปุ่ม ป้าย aria-label ไทย และสคริปต์/ฟอนต์ของเครื่อง', () => {
      const file = path.join(__dirname, dir, slug, 'index.html');
      const h = fs.readFileSync(file, 'utf8');
      const form = /<form class="craft-form"[\s\S]*?<\/form>/.exec(h);
      assert.ok(form, 'ไม่มีตัวเครื่อง');
      const btns = [...form[0].matchAll(/<button type="button" class="cc-k[^"]*" data-key="([^"]*)" aria-label="([^"]+)">([^<]*)<\/button>/g)];
      const keys = [...form[0].matchAll(/data-key="([^"]*)"/g)].map(m => m[1]);
      assert.deepStrictEqual(keys, ORDER[slug]);
      const pad = btns.map(m => m[3]);
      assert.deepStrictEqual(pad.map(x => x.replace(/&minus;/g, '−')), LABELS[slug]);
      for (const m of btns) assert.ok(/[฀-๿]|^\d$|^\d+$/.test(m[2].replace(/ /g, '')) || /เลข \d/.test(m[2]) || /[฀-๿]/.test(m[2]), 'aria-label ไม่ใช่ไทย: ' + m[2]);
      assert.ok(/data-key="back"[^>]*aria-label="ลบทีละตัว"/.test(form[0]) || slug === 'เครื่องคิดเลขวิทยาศาสตร์');
      for (const f of ['craft-engine.js', 'craft-calc-ui.js', 'craft-calc.css']) { assert.ok(h.includes('/' + f + '?v=') || h.includes(f + '?v='), 'ไม่โหลด ' + f); assert.ok(fs.existsSync(path.join(__dirname, dir, 'assets', f)), 'ไม่มีไฟล์ ' + f); }
      for (const f of ['craft-inter-Regular.woff2', 'craft-inter-Medium.woff2', 'craft-inter-SemiBold.woff2', 'craft-inter-Bold.woff2', 'craft-thai-Regular.woff2', 'craft-thai-SemiBold.woff2']) assert.ok(fs.existsSync(path.join(__dirname, dir, 'assets', f)), 'ไม่มีฟอนต์ ' + f);
      assert.ok(!/fonts\.(googleapis|gstatic)/.test(fs.readFileSync(path.join(__dirname, 'craft-calc.css'), 'utf8')), 'ห้ามโหลดฟอนต์จากโดเมนอื่น');
      // h1 และเนื้อหาเดิมยังอยู่ในหน้า (DOM เรียง h1 ก่อน แล้วค่อยตัวเครื่อง)
      assert.ok(h.indexOf('<h1>') > 0 && h.indexOf('<h1>') < h.indexOf('class="craft-form"'));
    });
  }
}

ok('ชื่อปุ่มตามตาราง: แป้นแอป (Daily = Math ล่าง 4×5) ใช้ id ชุดเดียวกัน และ Sci ไม่มีปุ่มที่แอปไม่มี', () => {
  assert.deepStrictEqual(ORDER['แอป'].slice(13), ORDER[''].slice(1));
  for (const bad of ['sinh', 'asin', 'p10', 'cube', 'root', 'cbrt', 'npr', 'ncr']) assert.ok(!ORDER['เครื่องคิดเลขวิทยาศาสตร์'].includes(bad), 'ปุ่มชั้น 2nd ต้องไม่มี data-key แยก: ' + bad);
});

ok('ปุ่ม 2nd/hyp มีผลกับการกดครั้งถัดไปครั้งเดียว และ DEG/RAD/GRAD, NORM/SCI/ENG วนครบ', () => {
  const s = E.newPage('sci');
  s.press('shift'); assert.strictEqual(s.shift, true); s.press('sin'); assert.strictEqual(s.expr, 'asin('); assert.strictEqual(s.shift, false);
  s.press('hyp'); s.press('cos'); assert.strictEqual(s.expr, 'asin(cosh('); assert.strictEqual(s.hyp, false);
  s.press('shift'); s.press('hyp'); s.press('tan'); assert.ok(s.expr.endsWith('atanh('));
  const t = E.newPage('sci');
  assert.strictEqual(t.angleLabel, 'DEG'); t.press('drg'); assert.strictEqual(t.angleLabel, 'RAD'); t.press('drg'); assert.strictEqual(t.angleLabel, 'GRAD'); t.press('drg'); assert.strictEqual(t.angleLabel, 'DEG');
  assert.strictEqual(t.formatLabel, 'NORM'); t.press('fmt'); assert.strictEqual(t.formatLabel, 'SCI'); t.press('fmt'); assert.strictEqual(t.formatLabel, 'ENG'); t.press('fmt'); assert.strictEqual(t.formatLabel, 'NORM');
  t.press('ac'); assert.strictEqual(t.angleLabel, 'DEG'); // AC ไม่ล้างโหมด
});

console.log(fails ? 'FAIL ' + fails + '/' + total : 'ALL PASS ' + total + ' checks');
process.exit(fails ? 1 : 0);
