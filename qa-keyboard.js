// ตัวตรวจการพิมพ์จากคีย์บอร์ดของเครื่องคิดเลข 3 หน้า (26 Dec 2026): คำ → ปุ่ม · คีย์เดี่ยวเดิม · ข้อความไทยเมื่อไม่รองรับ
// ใช้ engine + CraftKeyboard จริง (ไม่มี DOM) · ค่าที่ต้องได้คิดมือล่วงหน้า ไม่ได้อ่านจากผลของเครื่อง · รัน: node qa-keyboard.js
const assert = require('assert');
const E = require('./craft-engine.js');
const K = require('./craft-calc-ui.js');
let fails = 0, total = 0;
const tests = [];
const ok = (name, fn) => tests.push([name, fn]);

const IDS = {  // data-key ของแต่ละหน้า (ตามตารางปุ่มจริง)
  daily: ['clear', 'paren', 'percent', 'div', 'd7', 'd8', 'd9', 'mul', 'd4', 'd5', 'd6', 'sub', 'd1', 'd2', 'd3', 'add', 'sign', 'd0', 'dot', 'equals', 'back'],
  math: ['back', 'sqrt', 'cbrt', 'square', 'power', 'reciprocal', 'pi', 'factorial', 'npr', 'ncr', 'abs', 'mod', 'ans', 'clear', 'paren', 'percent', 'div', 'd7', 'd8', 'd9', 'mul', 'd4', 'd5', 'd6', 'sub', 'd1', 'd2', 'd3', 'add', 'sign', 'd0', 'dot', 'equals'],
  sci: ['shift', 'hyp', 'drg', 'fmt', 'ans', 'sin', 'cos', 'tan', 'log', 'ln', 'sq', 'pow', 'sqrt', 'fact', 'inv', 'lp', 'rp', 'pi', 'ee', 'exp', 'mc', 'mr', 'mp', 'mm', 'pct', '7', '8', '9', 'div', '4', '5', '6', 'mul', '1', '2', '3', 'sub', '0', '.', 'neg', 'add', 'ac', 'del', 'eq'],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function rig(kind, wait) {
  const page = E.newPage(kind);
  const ui = { msg: '', shown: false, sticky(m) { this.msg = m; this.shown = true; }, hide() { this.shown = false; } };
  const kb = K.create({ kind, page, KEYS: new Set(IDS[kind]), press: (id) => page.press(id), ui, wait: wait || 1500 });
  const r = { page, kb, ui, async type(text, delay) { for (const ch of text) { kb.handleKey(ch); if (delay) await sleep(delay); } }, enter() { kb.handleKey('Enter'); }, get res() { return page.snap().result; }, get expr() { return page.snap().expression; } };
  return r;
}
const num = (s) => parseFloat(String(s).replace(/,/g, '').replace('−', '-'));
const near = (a, b) => Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b));
const thai = (s) => /[ก-๙]/.test(s);

// ---- ชื่อฟังก์ชัน sci (ค่าคิดมือ) ----
const SCI = [['sqrt(3^2+4^2)', 5], ['log(1000)', 3], ['ln(e^2)', 2], ['tan(45)', 1], ['sin(30)', 0.5], ['pi*2', 2 * Math.PI], ['cos(60)', 0.5], ['asin(0.5)', 30],
  ['acos(0.5)', 60], ['atan(1)', 45], ['exp(0)', 1], ['exp(1)', Math.E], ['2*sqrt(16)+1', 9], ['sqrt(log(100)*8)', 4], ['SIN(30)', 0.5], ['Sqrt(25)', 5], ['cbrt(27)', 3],
  ['sinh(0)', 0], ['cosh(0)', 1], ['tanh(0)', 0], ['asinh(0)', 0], ['acosh(1)', 0], ['atanh(0)', 0], ['5x3', 15], ['e*1', Math.E], ['p*1', Math.PI], ['5!', 120], ['3npr2', 6], ['5ncr2', 10], ['sin30', 0.5], ['1E3+1', 1001]];
for (const [t, want] of SCI) ok('sci พิมพ์ ' + t + ' = ' + want.toPrecision(8), async () => { const r = rig('sci'); await r.type(t); r.enter(); assert.ok(!r.ui.shown, 'ห้ามมีข้อความ: ' + r.ui.msg); assert.ok(near(num(r.res), want), t + ' ได้ ' + r.res + ' นิพจน์ ' + r.expr); });

const MATH = [['7*3', 21], ['sqrt(3^2+4^2)', 5], ['2^3', 8], ['pi*2', 2 * Math.PI], ['5!', 120], ['cbrt(27)', 3], ['abs(-5)', 5], ['abs(2-9)+1', 8], ['7mod3', 1], ['5npr2', 20], ['5ncr2', 10], ['sqrt(16)+1', 5]];
for (const [t, want] of MATH) ok('math พิมพ์ ' + t + ' = ' + want.toPrecision(8), async () => { const r = rig('math'); await r.type(t); r.enter(); assert.ok(!r.ui.shown, 'ห้ามมีข้อความ: ' + r.ui.msg); assert.ok(near(num(r.res), want), t + ' ได้ ' + r.res + ' นิพจน์ ' + r.expr); });
for (const [t, want] of [['7*3', 21], ['(2+3)*4', 20], ['50+10%', 55], ['5x3', 15], ['7x3', 21]]) ok('daily พิมพ์ ' + t + ' = ' + want, async () => { const r = rig('daily'); await r.type(t); r.enter(); assert.ok(!r.ui.shown); assert.strictEqual(num(r.res), want); });

// ---- "(" ไม่ซ้อน และ 2nd/hyp ค้างอยู่ก็ได้ชื่อที่พิมพ์ ----
ok('sci: พิมพ์ sin( ได้ sin( ตัวเดียว ไม่ใช่ sin((', async () => { const r = rig('sci'); await r.type('sin('); assert.strictEqual(r.expr, 'sin('); await r.type('sqrt('); assert.strictEqual(r.expr, 'sin(√('); });
ok('sci: 2nd ค้างแล้วพิมพ์ sin(30) ได้ sin ไม่ใช่ asin และ DEG ยังเดิม', async () => { const r = rig('sci'); r.page.press('shift'); await r.type('sin(30)'); r.enter(); assert.ok(near(num(r.res), 0.5)); assert.strictEqual(r.page.angleLabel, 'DEG'); });
ok('sci: hyp ค้างแล้วพิมพ์ cos(0) ได้ cos', async () => { const r = rig('sci'); r.page.press('hyp'); await r.type('cos(0)'); assert.strictEqual(r.expr, 'cos(0)'); });
ok('sci: 2nd ค้างแล้วพิมพ์ log(1000) ได้ log ไม่ใช่ 10^(', async () => { const r = rig('sci'); r.page.press('shift'); await r.type('log(1000)'); r.enter(); assert.strictEqual(num(r.res), 3); });
ok('math: sqrt แล้ว ( ใส่วงเล็บเดียว', async () => { const r = rig('math'); await r.type('sqrt('); assert.strictEqual(r.expr, '√('); });

// ---- คีย์เดี่ยวเดิมและความชนกัน ----
ok('sci: c เดี่ยวล้างภายใน 2 วินาที (เวลารอของจริง 1500ms)', async () => { const r = rig('sci', 1500); await r.type('12+3c'); assert.ok(r.page.expr.startsWith('12+3')); assert.strictEqual(r.kb.pending, 'c'); assert.ok(r.ui.shown && thai(r.ui.msg), 'ต้องเห็นว่ากำลังพิมพ์ c'); await sleep(1650); assert.strictEqual(r.page.expr, ''); assert.ok(!r.ui.shown); });
ok('sci: พิมพ์ช้า 900ms ต่อตัว c-o-s ไม่ล้างโจทย์', async () => { const r = rig('sci', 600); await r.type('9+c', 0); await sleep(350); await r.type('o', 0); await sleep(350); await r.type('s(60)', 0); r.enter(); assert.ok(near(num(r.res), 9.5), r.res + ' ' + r.expr); });
ok('sci: c, e, p, x, E ตัวเดียวเมื่อตามด้วยตัวที่ไม่ใช่อักษร', async () => { const r = rig('sci'); await r.type('2e'); r.kb.handleKey('+'); assert.strictEqual(r.expr, '2e+'); r.kb.handleKey('p'); r.kb.handleKey('+'); assert.strictEqual(r.expr, '2e+π+'); r.kb.handleKey('c'); r.kb.handleKey('Enter'); assert.ok(r.page.expr === '' || r.page.lastExpr === null); });
ok('sci: คำสองคีย์ต่อกัน (ee, pp, ce) แยกเป็นคีย์เดี่ยวสองครั้ง', async () => { const r = rig('sci'); await r.type('ee'); r.kb.handleKey('+'); assert.strictEqual(r.expr, 'ee+'); });
ok('sci: Esc ล้างคำที่ค้างและโจทย์', async () => { const r = rig('sci'); await r.type('1+co'); r.kb.handleKey('Escape'); assert.strictEqual(r.page.expr, ''); assert.strictEqual(r.kb.pending, ''); assert.ok(!r.ui.shown); });
ok('sci: Backspace ลบตัวอักษรที่ค้างทีละตัว ไม่ลบโจทย์', async () => { const r = rig('sci'); await r.type('1+co'); r.kb.handleKey('Backspace'); assert.strictEqual(r.kb.pending, 'c'); assert.strictEqual(r.page.expr, '1+'); r.kb.handleKey('Backspace'); assert.strictEqual(r.kb.pending, ''); assert.ok(!r.ui.shown); });
ok('daily: x = คูณ, c = ล้าง', async () => { const r = rig('daily', 40); await r.type('6x7'); assert.strictEqual(r.expr, '6×7'); r.kb.handleKey('c'); await sleep(120); assert.strictEqual(r.expr, ''); });
ok('คีย์ตัวเดียวเดิมอื่นๆ ยังเหมือนเดิม: , = จุด · − · ÷ × · Enter =', async () => { const r = rig('sci'); await r.type('1,5×2÷3−1'); assert.strictEqual(r.page.expr, '1.5×2÷3−1'); });

// ---- ไม่รองรับ → ข้อความไทย ไม่มีคำตอบ ----
function blocked(kind, text, why) {
  // Poom 27 Dec 2026: ข้อความขึ้นตอนพิมพ์ตัวที่ไม่รองรับ (ไม่ตัดทิ้งเงียบๆ) · ตัวนั้นไม่เข้าโจทย์ · คีย์ที่ใช้ได้ถัดไปทำงานตามปกติ
  ok(kind + ': ' + text + ' → ข้อความไทยขึ้น และตัวที่ไม่รองรับไม่เข้าโจทย์ (' + why + ')', async () => {
    const r = rig(kind); let seen = '';
    for (const ch of text) { r.kb.handleKey(ch); if (r.ui.shown && thai(r.ui.msg)) seen = r.ui.msg; }
    assert.ok(seen, 'ต้องเคยมีข้อความไทย');
    const ex = r.expr;
    for (const bad of ['foo', 'sqr(', 'abs', '&', '^', '!', 'ก', 'log', 'sin', 'pi', 'mod']) {
      const okHere = (kind === 'sci' && ['sin', 'log', 'pi'].includes(bad)) || (kind === 'math' && ['abs', 'pi', 'mod', '^'].includes(bad)) || (kind === 'sci' && bad === '^');
      if (!okHere) assert.ok(!ex.includes(bad), 'โจทย์มี ' + bad + ': ' + ex);
    }
  });
}
blocked('sci', 'foo(2)', 'ไม่รู้จัก'); blocked('sci', 'sqr(9)', 'ชื่อไม่ครบ'); blocked('sci', '2&3', 'อักขระ'); blocked('sci', 'abs(2)', 'sci ไม่มีปุ่ม abs'); blocked('sci', 'mod', 'ของ /แอป/');
blocked('daily', 'sqrt(16)', 'ไม่มีฟังก์ชัน'); blocked('daily', '2^3', '^'); blocked('daily', 'sin(30)', 'sin'); blocked('daily', 'pi*2', 'pi'); blocked('daily', '2!', '!'); blocked('daily', 'abs(2)', 'abs');
blocked('math', 'sin(30)', 'ของ sci'); blocked('math', 'log(1000)', 'ของ sci'); blocked('math', '2e3', 'e'); blocked('daily', 'ก', 'อักษรไทย'); blocked('sci', 'ก', 'อักษรไทย'); blocked('math', 'ก', 'อักษรไทย');
ok('daily: พิมพ์ sqrt แล้วข้อความขึ้น และ sqrt ไม่เข้าโจทย์ (คีย์ที่ใช้ได้ถัดไป เช่น "(" ทำงานตามปกติ ตามที่ Poom สั่ง 27 Dec)', async () => { const r = rig('daily'); await r.type('sqrt'); assert.ok(r.ui.shown && /sqrt/.test(r.ui.msg)); assert.strictEqual(r.expr, ''); });
ok('ข้อความค้างจน Esc หรือ Backspace หรือกดปุ่มบนจอ แล้วคิดต่อได้', async () => {
  for (const how of ['Escape', 'Backspace', 'click']) {
    const r = rig('daily'); await r.type('z');
    assert.ok(r.ui.shown); await sleep(50); assert.ok(r.ui.shown, 'ต้องค้าง');
    if (how === 'click') r.kb.onClick({ closest: () => null }); else r.kb.handleKey(how);
    assert.ok(!r.ui.shown, how); await r.type('1+1'); r.enter(); assert.strictEqual(r.res, '2', how);
  }
});
ok('ข้อความเตือนไม่ขวางคีย์ถัดไป: คีย์ที่ใช้ได้ทำงานครั้งแรกทันที ข้อความหาย ตัวที่ไม่รองรับไม่เข้าโจทย์', async () => {
  for (const kind of ['daily', 'math', 'sci']) {
    const r = rig(kind); r.kb.handleKey('&');
    assert.ok(r.ui.shown && thai(r.ui.msg), kind + ': ต้องมีข้อความไทย'); assert.strictEqual(r.expr, '', kind + ': ตัวที่ไม่รองรับห้ามเข้าโจทย์');
    r.kb.handleKey('7'); assert.ok(!r.ui.shown, kind + ': ข้อความต้องหายเมื่อคีย์ถัดไปทำงาน'); assert.ok(!r.kb.error); assert.strictEqual(r.expr, '7', kind + ': เลข 7 ต้องเข้าครั้งแรก');
    await r.type('+3'); r.enter(); assert.strictEqual(num(r.res), 10, kind);
  }
});
ok('ตัวไม่รองรับซ้ำติดกัน: ข้อความขึ้นทุกครั้ง ไม่เข้าโจทย์ แล้วคีย์ที่ใช้ได้ยังทำงาน', async () => { const r = rig('daily'); await r.type('1&'); assert.ok(r.ui.shown); assert.strictEqual(r.expr, '1'); await r.type('&'); assert.ok(r.ui.shown); assert.strictEqual(r.expr, '1'); await r.type('2'); assert.ok(!r.ui.shown); assert.strictEqual(r.expr, '12'); });
function bare(errMs) {
  const page = E.newPage('daily'), ui = { shown: false, msg: '', sticky(m) { this.msg = m; this.shown = true; }, hide() { this.shown = false; } };
  return { page, ui, kb: K.create({ kind: 'daily', page, KEYS: new Set(IDS.daily), press: (id) => page.press(id), ui, errMs }) };
}
ok('ข้อความเตือนหายเองที่ 4 วินาที (ค่าเริ่มต้น) ไม่หายก่อน แล้วพิมพ์ต่อได้', async () => {
  const { page, ui, kb } = bare(); kb.handleKey('&'); assert.ok(ui.shown);
  await sleep(3500); assert.ok(ui.shown, 'ต้องยังอยู่ที่ 3.5 วินาที'); await sleep(800); assert.ok(!ui.shown, 'ต้องหายที่ 4 วินาที'); assert.ok(!kb.error);
  kb.handleKey('5'); assert.strictEqual(page.snap().expression, '5');
});
ok('ข้อความที่สองไม่ถูกตัวจับเวลาของข้อความแรกลบก่อนเวลา', async () => { const { ui, kb } = bare(200); kb.handleKey('&'); await sleep(120); kb.handleKey('&'); await sleep(120); assert.ok(ui.shown, 'ต้องยังอยู่'); await sleep(150); assert.ok(!ui.shown); });
ok('daily: ")" ที่ไม่มีวงเล็บเปิด และ "(" ที่ปุ่มใส่ไม่ได้ → ข้อความ', async () => { let r = rig('daily'); await r.type('2)'); assert.ok(r.kb.error && thai(r.ui.msg)); r = rig('daily'); await r.type('(2+3'); r.kb.handleKey('('); assert.ok(r.kb.error && thai(r.ui.msg)); });
ok('ตัวเลขเกินจำนวนหลักสูงสุดที่เครื่องไม่รับ → ข้อความ (daily 15 หลัก, ปกติ 14 ไม่ขึ้น)', async () => {
  let r = rig('daily'); await r.type('1'.repeat(15)); assert.ok(!r.kb.error); await r.type('1'); assert.ok(r.kb.error && thai(r.ui.msg));
  r = rig('daily'); await r.type('0'); await r.type('0'); assert.ok(!r.kb.error, 'พิมพ์ 0 ซ้ำต้องไม่ใช่ข้อผิดพลาด');
  r = rig('daily'); await r.type('5'); r.enter(); await r.type('5'); assert.ok(!r.kb.error, 'พิมพ์เลขใหม่หลังกดเท่ากับต้องไม่ขึ้นข้อความ');
  r = rig('daily'); await r.type('7+7'); r.enter(); await r.type('7'); assert.ok(!r.kb.error);
});
ok('sci: นิพจน์ยาวเกิน 120 ตัวแล้วพิมพ์เลขต่อ → ข้อความ', async () => { const r = rig('sci'); await r.type('1+'.repeat(60)); await r.type('9'); assert.ok(r.kb.error && thai(r.ui.msg)); });
ok('ข้อความเตือนบอกคำที่ใช้ไม่ได้ ที่ที่ใช้ได้ และว่าไม่ได้ใส่ในโจทย์', async () => { const r = rig('daily'); await r.type('sqrt'); assert.ok(r.ui.msg.includes('sqrt') && r.ui.msg.includes('ไม่ได้ใส่ในโจทย์') && r.ui.msg.includes('วิทยาศาสตร์'), r.ui.msg); });

// ---- Poom 27 Dec 2026 (kidlek-wrong-answer): ชื่อฟังก์ชันที่หน้านั้นไม่มี/คำไม่รู้จัก ≥2 ตัว → ข้ามค่าทั้งก้อน · Enter / = ไม่ให้คำตอบ · ข้อความไทย ----
const noAnswer = (r) => (r.page.lastExpr === undefined ? r.page.input.lastExpression : r.page.lastExpr) === null;
const GAPS = [['daily', 'log(1000)'], ['math', 'log(1000)'], ['daily', '2+tan(45)'], ['math', '2+tan(45)'], ['daily', 'tan45'], ['math', 'tan45'], ['daily', 'sin(30)'], ['math', 'sin(30)'],
  ['daily', '2+abc(3)'], ['math', '2+abc(3)'], ['sci', '2+abc(3)'], ['daily', '2+foo(3+(4*2))'], ['math', '2+foo(3+(4*2))'], ['sci', '2+foo(3+(4*2))'], ['sci', '2+abc7'], ['daily', '5+sqrt(16)'],
  ['sci', 'abs(2)+1'], ['daily', 'pi*2'], ['sci', 'mod'], ['daily', '2+tank(3)'], ['sci', '1+qq(9)']];
for (const [kind, text] of GAPS) for (const eq of ['Enter', '=']) {
  ok('ขาดส่วน ' + kind + ': ' + text + ' + ' + eq + ' → ไม่มีคำตอบ ข้อความไทย', async () => {
    const r = rig(kind); await r.type(text); assert.ok(r.kb.incomplete, 'ต้องจำว่าโจทย์ขาด'); r.kb.handleKey(eq);
    assert.ok(noAnswer(r), 'ห้ามมีคำตอบ: ' + r.res); assert.ok(r.ui.shown && thai(r.ui.msg) && r.ui.msg.includes('จึงไม่แสดงคำตอบ'), r.ui.msg);
    for (const skipped of ['1000', '45', '30', '16', '(9)']) assert.ok(!r.expr.includes(skipped), 'ค่าที่ถูกข้ามต้องไม่เข้าโจทย์ (' + skipped + '): ' + r.expr);
  });
}
ok('ขาดส่วน: ค่าของฟังก์ชันที่ไม่รองรับไม่เข้าโจทย์ (2+tan(45) บนหน้าแรก → จอเหลือ 2+)', async () => { const r = rig('daily'); await r.type('2+tan(45)'); assert.strictEqual(r.expr, '2+'); });
ok('ขาดส่วน: วงเล็บซ้อน ข้ามจนถึงตัวปิดที่คู่กัน แล้วต่อด้วย +1 ได้', async () => { const r = rig('daily'); await r.type('foo(3+(4*2))+1'); assert.strictEqual(r.expr, '1'); assert.ok(r.kb.incomplete); r.enter(); assert.ok(noAnswer(r)); });
ok('ขาดส่วน: เลขที่พิมพ์ติดกัน tan45 ข้ามทั้งเลข ไม่เหลือ 5', async () => { const r = rig('daily'); await r.type('tan45'); assert.strictEqual(r.expr, ''); r.enter(); assert.ok(noAnswer(r)); });
ok('ขาดส่วน: ข้อความเตือนหายเองได้ แต่ Enter ยังไม่ให้คำตอบ (สถานะอยู่จนกด Esc/AC/ลบ)', async () => {
  const page = E.newPage('daily'), ui = { shown: false, msg: '', sticky(m) { this.msg = m; this.shown = true; }, hide() { this.shown = false; } };
  const kb = K.create({ kind: 'daily', page, KEYS: new Set(IDS.daily), press: (id) => page.press(id), ui, errMs: 150 });
  for (const c of 'log(9)') kb.handleKey(c);
  await sleep(300); assert.ok(!ui.shown); assert.ok(kb.incomplete); kb.handleKey('Enter'); assert.ok(ui.shown && page.input.lastExpression === null);
});
for (const how of ['Escape', 'Delete', 'Backspace', 'click-clear', 'click-back']) ok('ขาดส่วน: ' + how + ' ล้างสถานะ แล้วคิดต่อได้ถูก', async () => {
  const r = rig('daily'); await r.type('1+log(5)');
  const click = (key) => r.kb.onClick({ closest: (q) => (q === '[data-key]' ? { dataset: { key } } : null) });
  if (how === 'click-clear') click('clear'); else if (how === 'click-back') click('back'); else r.kb.handleKey(how);
  assert.ok(!r.kb.incomplete, how);
  r.page.press('clear');
  await r.type('1+1'); r.enter(); assert.strictEqual(r.res, '2', how);
});
ok('ขาดส่วน: ปุ่ม = บนจอ (gate) ถูกกันและขึ้นข้อความ · ปุ่มอื่นผ่าน', async () => { const r = rig('daily'); await r.type('3+sin(2)'); assert.strictEqual(r.kb.gate('equals'), true); assert.ok(r.ui.shown && noAnswer(r)); assert.strictEqual(r.kb.gate('d5'), false); const s = rig('sci'); await s.type('3+abc(2)'); assert.strictEqual(s.kb.gate('eq'), true); });
ok('ไม่ขาด: gate ไม่กันปุ่ม = ตอนโจทย์ปกติ', async () => { const r = rig('daily'); await r.type('3+4'); assert.strictEqual(r.kb.gate('equals'), false); });
for (const kind of ['daily', 'math', 'sci']) ok(kind + ': 12+q5 (ตัวอักษรเดียวพิมพ์พลาด) พิมพ์ต่อได้ทันทีและได้ 17', async () => {
  const r = rig(kind); await r.type('12+q5'); assert.ok(!r.kb.incomplete, 'ตัวเดียวไม่ทำให้โจทย์ขาด'); r.enter(); assert.strictEqual(r.res, '17'); });
ok('sci: tan45 = 1 (ไม่เปลี่ยน)', async () => { const r = rig('sci'); await r.type('tan45'); r.enter(); assert.ok(near(num(r.res), 1)); assert.ok(!r.kb.incomplete); });
ok('sci: log(1000)=3 sin(30)=0.5 ยังได้และไม่ขาด', async () => { for (const [t, w] of [['log(1000)', 3], ['sin(30)', 0.5]]) { const r = rig('sci'); await r.type(t); r.enter(); assert.ok(near(num(r.res), w), t); assert.ok(!r.kb.incomplete); } });
ok('ฟังก์ชันที่หน้านั้นมี ไม่ถูกข้าม: math sqrt(16)+1=5, abs(-5)=5', async () => { for (const [t, w] of [['sqrt(16)+1', 5], ['abs(-5)', 5]]) { const r = rig('math'); await r.type(t); r.enter(); assert.strictEqual(num(r.res), w, t); } });
ok('ขาดส่วนแล้วพิมพ์เลขต่อ ไม่ทำให้ได้คำตอบผิด (5+log(10)3 = ไม่มีคำตอบ)', async () => { const r = rig('daily'); await r.type('5+log(10)3'); r.enter(); assert.ok(noAnswer(r)); });

(async () => {
  for (const [name, fn] of tests) { total++; try { await fn(); console.log('PASS ' + name); } catch (e) { fails++; console.log('FAIL ' + name + '\n  ' + String(e.message).split('\n').slice(0, 4).join('\n  ')); } }
  console.log((total - fails) + '/' + total + ' ผ่าน');
  process.exit(fails ? 1 : 0);
})();
