/* คีย์บอร์ดคอมของเครื่องคิดเลข 3 หน้า: สะสมตัวอักษรเป็นชื่อฟังก์ชัน (sin, sqrt, pi ...) แล้วแปลงเป็นปุ่มจริง
 * ไม่แตะ DOM (หน้าเว็บส่ง press และ ui เข้ามา) จึงรันเทสต์ใน node ได้ · ใช้ผ่าน window.CraftKeyboard.create(...) */
(function (root) {
  'use strict';
  const MINUS = '−';
  function create(o) {
    const kind = o.kind, page = o.page, KEYS = o.KEYS, press = o.press, ui = o.ui;
    const isSci = kind === 'sci', isMath = kind === 'math';
    const SCI_WORDS = {
      sin: ['sin', 0, 0], cos: ['cos', 0, 0], tan: ['tan', 0, 0], asin: ['sin', 1, 0], acos: ['cos', 1, 0], atan: ['tan', 1, 0],
      sinh: ['sin', 0, 1], cosh: ['cos', 0, 1], tanh: ['tan', 0, 1], asinh: ['sin', 1, 1], acosh: ['cos', 1, 1], atanh: ['tan', 1, 1],
      log: ['log', 0, 0], ln: ['ln', 0, 0], exp: ['ln', 1, 0], sqrt: ['sqrt', 0, 0], cbrt: ['sqrt', 1, 0],
      pi: ['pi', 0, 0], ans: ['ans', 0, 0], npr: ['fact', 1, 0], ncr: ['inv', 1, 0],
    };
    const MATH_WORDS = ['sqrt', 'cbrt', 'abs', 'pi', 'ans', 'npr', 'ncr', 'mod'];
    const ALL_WORDS = new Set(Object.keys(SCI_WORDS).concat(MATH_WORDS));
    const PREFIXES = new Set();
    ALL_WORDS.forEach((w) => { for (let i = 1; i < w.length; i++) PREFIXES.add(w.slice(0, i)); });
    const isSciWord = (w) => Object.prototype.hasOwnProperty.call(SCI_WORDS, w);
    const wordOnPage = (w) => (isSci ? isSciWord(w) && KEYS.has(SCI_WORDS[w][0]) : isMath ? MATH_WORDS.includes(w) && KEYS.has(w) : false);
    const WORD_WAIT = o.wait || 1500;   // ตัวอักษรเดี่ยวที่ยังเป็นต้นคำ (c, e, p) รอคำต่อไม่เกินเท่านี้ แล้วทำหน้าที่คีย์เดี่ยว (c = ล้าง ต้องไม่เกิน 2 วินาที)
    const TAIL = ' · ไม่ได้ใส่ในโจทย์';
    const ERR_MS = o.errMs || 4000;   // ข้อความเตือนหายเองใน 4 วินาที (Poom 27 Dec 2026) · คีย์ที่ใช้ได้ถัดไปทำงานทันทีและข้อความหายด้วย
    let buf = '', bufTimer = 0, kbErr = false, errTimer = 0, skipParen = null, absDepths = [];
    // โจทย์ขาดส่วนหนึ่ง (Poom 27 Dec 2026): ชื่อฟังก์ชันที่หน้านี้ไม่มี/คำที่ไม่รู้จักตั้งแต่ 2 ตัวอักษร ถูกข้ามทั้งก้อน (วงเล็บจนถึงตัวปิดที่คู่กัน หรือเลขที่พิมพ์ติดกัน)
    // gap = ต้องไม่แสดงคำตอบจนกว่าจะกด Esc / AC / ลบ · skip = กำลังข้ามค่าของคำนั้น · unk = ตัวอักษรเดี่ยวที่เพิ่งถูกปฏิเสธ (ถ้าตามด้วยตัวอักษรอีกตัว = คำที่ไม่รู้จัก)
    let gap = false, skip = null, unk = '', uw = '';
    const changed = () => { if (ui.changed) ui.changed(); };

    const exprNow = () => (isSci ? page.expr : page.input.expression);
    function openParens() { const e = exprNow(); return (e.match(/\(/g) || []).length - (e.match(/\)/g) || []).length; }
    const stickyMsg = (msg) => ui.sticky(msg), hideSticky = () => ui.hide();
    function clearBuf() { clearTimeout(bufTimer); bufTimer = 0; buf = ''; }
    function resetKb() {
      const had = kbErr || buf !== '';
      clearBuf(); clearTimeout(errTimer); errTimer = 0; kbErr = false; skipParen = null; absDepths = []; unk = '';
      if (had) hideSticky();
    }
    // ตัวที่ไม่รองรับไม่เข้าโจทย์ · ข้อความขึ้น แล้วหายเองใน ERR_MS หรือเมื่อคีย์ถัดไปทำงาน (ไม่ตัดทิ้งเงียบๆ)
    function warn(msg) {
      kbErr = true; stickyMsg(msg);
      clearTimeout(errTimer); errTimer = setTimeout(() => { errTimer = 0; if (kbErr) resetKb(); }, ERR_MS);
    }
    function fail(msg) { clearBuf(); skipParen = null; warn(msg + TAIL); return false; }
    function clearGap() { const had = gap || skip; gap = false; skip = null; unk = ''; uw = ''; if (had) changed(); }
    function warnGap() { warn('หน้านี้ไม่มี “' + uw + '” จึงไม่แสดงคำตอบ · กด Esc หรือ ⌫ เพื่อเริ่มใหม่'); }
    function hintFor(w) {
      if (isSci) return '';
      if (isSciWord(w) && !MATH_WORDS.includes(w)) return ' · ใช้ได้ที่หน้าเครื่องคิดเลขวิทยาศาสตร์';
      return isMath ? '' : ' · ใช้ได้ที่หน้า /แอป/ หรือหน้าเครื่องคิดเลขวิทยาศาสตร์';
    }
    function badWord(w) {
      if (w.length >= 2) { gap = true; skip = { k: 'await' }; uw = w; unk = ''; changed(); }
      else if (/^[A-Za-z]$/.test(w)) unk = w;
      if (ALL_WORDS.has(w)) return fail('หน้านี้ไม่มี “' + w + '”' + hintFor(w));
      return fail('ไม่รู้จัก “' + w + '” ใช้ได้เฉพาะชื่อฟังก์ชันที่มีปุ่มในหน้านี้');
    }
    function badChar(ch) {
      if (/^[A-Za-z]$/.test(ch)) unk = ch;
      if (/[฀-๿]/.test(ch)) return fail('กำลังพิมพ์ภาษาไทยอยู่ สลับคีย์บอร์ดเป็นภาษาอังกฤษก่อน');
      return fail('หน้านี้ใช้ “' + ch + '” ไม่ได้');
    }

    function singleId(ch) {
      const sci = isSci;
      if (/^[0-9]$/.test(ch)) return sci ? ch : 'd' + ch;
      switch (ch) {
        case '.': case ',': return sci ? '.' : 'dot';
        case '+': return 'add';
        case '-': case MINUS: return 'sub';
        case '*': case '×': case 'x': case 'X': return 'mul';
        case '/': case '÷': return 'div';
        case '%': return sci ? 'pct' : 'percent';
        case 'Enter': case '=': return sci ? 'eq' : 'equals';
        case 'Backspace': return sci ? 'del' : 'back';
        case 'Escape': case 'Delete': case 'c': case 'C': return sci ? 'ac' : 'clear';
        case '(': return sci ? 'lp' : 'paren';
        case ')': return sci ? 'rp' : 'paren';
        case '^': return sci ? 'pow' : (isMath ? 'power' : null);
        case '!': return sci ? 'fact' : (isMath ? 'factorial' : null);
        case 'p': case 'P': return sci || isMath ? 'pi' : null;
        case 'e': return sci ? 'ee' : null;
        case 'E': return sci ? 'exp' : null;
      }
      return null;
    }

    // ปุ่มเดี่ยว: คืน true เมื่อกดแล้ว · false = ข้อความเตือนขึ้นแล้ว
    function pressSingle(ch) {
      const id = singleId(ch);
      if (!id || !KEYS.has(id)) return badChar(ch);
      // abs( ที่พิมพ์เป็นคำ: “)” ที่ตรงกันปิดแท่ง | ให้ (ปุ่ม |x| ไม่ใส่วงเล็บ)
      if (isMath && ch === ')' && absDepths.length && (exprNow().split('|').length - 1) % 2 === 1 && openParens() === absDepths[absDepths.length - 1]) {
        absDepths.pop(); press('abs'); return true;
      }
      if (!isSci && (ch === '(' || ch === ')')) {
        const closes = page.input.parenCloses;
        if (ch === '(' && closes) return fail('ตอนนี้ใส่ “(” ไม่ได้ ปิดวงเล็บที่เปิดค้างด้วย “)” ก่อน');
        if (ch === ')' && !closes) return fail('ยังไม่มีวงเล็บเปิดให้ปิด “)”');
      }
      const digit = /^[0-9]$/.test(ch);
      const before = exprNow(), fresh = isSci ? page.lastExpr !== null : page.input._justEvaluated;
      press(id);
      if (digit && !fresh && exprNow() === before && !(ch === '0' && /(?:^|[^0-9.])0$/.test(before))) return fail('ตัวเลขยาวเกินที่เครื่องรับได้');
      return true;
    }

    function pressWord(w) {
      if (!wordOnPage(w)) return badWord(w);
      const before = exprNow();
      if (isSci) { const s = SCI_WORDS[w]; page.shift = !!s[1]; page.hyp = !!s[2]; press(s[0]); }
      else press(w);
      const after = exprNow();
      // "(" ที่พิมพ์ตามหลังชื่อต้องไม่ซ้อนกับวงเล็บที่ปุ่มใส่ให้ (math: √ ∛ ไม่มีวงเล็บ ผู้ใช้พิมพ์เองได้ · abs ปุ่มเปิดแท่ง | ให้ ไม่ใช่วงเล็บ)
      skipParen = after !== before && (after.endsWith('(') || w === 'abs') ? after : null;
      if (isMath && w === 'abs' && (after.split('|').length - 1) % 2 === 1) absDepths.push(openParens());
      return true;
    }

    // บัฟเฟอร์เป็นคำสมบูรณ์หรือตัวเดี่ยวที่ใช้ได้ → ทำ · ไม่ใช่ → ข้อความเตือน
    function commitBuf() {
      if (buf === '') return true;
      const raw = buf, w = raw.toLowerCase();
      clearBuf(); hideSticky();
      if (ALL_WORDS.has(w)) return pressWord(w);
      if (raw.length === 1) return pressSingle(raw);
      return badWord(w);
    }
    function showBuf() {
      stickyMsg('กำลังพิมพ์ “' + buf + '” · พิมพ์ต่อให้ครบชื่อ หรือกด ⌫ ลบ');
      clearTimeout(bufTimer);
      if (buf.length === 1 || ALL_WORDS.has(buf.toLowerCase())) bufTimer = setTimeout(() => { bufTimer = 0; commitBuf(); }, WORD_WAIT);
    }
    function typeLetter(ch) {
      if (unk) { badWord(unk + ch); return; }   // ตัวอักษรเดี่ยวที่ถูกปฏิเสธ + ตัวอักษรถัดไป = คำที่ไม่รู้จัก
      const nb = buf + ch, w = nb.toLowerCase();
      if (PREFIXES.has(w)) { buf = nb; showBuf(); return; }
      if (ALL_WORDS.has(w)) { buf = nb; commitBuf(); return; }
      if (buf !== '') {
        // คำเดิมจบแล้ว (sin หรือตัวเดี่ยว) ตามด้วยตัวอักษรที่ต่อไม่ได้ → ทำคำเดิม แล้วเริ่มคำใหม่ · ถ้าคำเดิมไม่ใช่คำ → ไม่รู้จัก
        if (ALL_WORDS.has(buf.toLowerCase()) || buf.length === 1) {
          if (commitBuf()) typeLetter(ch);
          else if (skip) badWord(uw + ch);   // คำเดิมใช้ไม่ได้ และตัวอักษรนี้เป็นส่วนของคำนั้น
          else if (unk) typeLetter(ch);
          return;
        }
        clearBuf(); hideSticky(); badWord(w); return;
      }
      if (singleId(ch)) { pressSingle(ch); return; }
      badWord(w);
    }

    // ข้ามค่าของคำที่ใช้ไม่ได้: true = กลืนคีย์นี้ (ไม่แตะข้อความเตือน)
    function skipKey(ch, isLetter) {
      if (ch === 'Escape' || ch === 'Delete' || ch === 'Backspace') { skip = null; return false; }
      if (skip.k === 'await') {
        if (isLetter) { badWord(uw + ch); return true; }
        if (ch === '(') { skip = { k: 'paren', d: 1 }; return true; }
        if (/^[0-9.,]$/.test(ch)) { skip = { k: 'num' }; return true; }
        skip = null; return false;   // คำนี้ไม่มีค่าตามหลัง: โจทย์ยังขาด (gap) แต่คีย์นี้ทำงานต่อ
      }
      if (skip.k === 'num') {
        if (/^[0-9.,]$/.test(ch)) return true;
        skip = null; return false;
      }
      if (ch === 'Enter' || ch === '=') { skip = null; return false; }   // วงเล็บไม่ปิด: จบการข้าม
      if (ch === '(') skip.d++;
      else if (ch === ')' && --skip.d === 0) skip = null;
      return true;
    }

    function handleKey(ch) {
      const isLetter = /^[A-Za-z]$/.test(ch);
      if (skip && skipKey(ch, isLetter)) return;
      const keepUnk = isLetter ? unk : '';
      if (kbErr) resetKb();   // ข้อความเตือนไม่ขวางคีย์ถัดไป: ปิดข้อความ แล้วคีย์นี้ทำงานทันทีในครั้งแรก
      unk = keepUnk;
      if (isLetter) { typeLetter(ch); return; }
      if (ch === 'Backspace' && buf !== '') { buf = buf.slice(0, -1); if (buf === '') { clearBuf(); hideSticky(); } else showBuf(); return; }
      if (ch === 'Escape' || ch === 'Delete') { clearBuf(); hideSticky(); skipParen = null; absDepths = []; clearGap(); }
      else if (buf !== '') { commitBuf(); if (skip && skipKey(ch, false)) return; }
      if (ch === 'Backspace') clearGap();
      if (gap && (ch === 'Enter' || ch === '=')) { warnGap(); return; }
      if (ch === '(' && skipParen !== null && skipParen === exprNow()) { skipParen = null; return; }
      skipParen = null;
      pressSingle(ch);
    }

    function onClick(target) {
      if (target && target.closest && target.closest('[data-cc-res]')) return;
      const k = target && target.closest && target.closest('[data-key]');
      if (k && /^(?:clear|ac|back|del)$/.test(k.dataset.key)) clearGap();   // AC / ปุ่มลบบนจอล้างสถานะโจทย์ขาด
      if (kbErr || buf !== '') resetKb(); else { skipParen = null; absDepths = []; }
    }
    // ปุ่ม = บนจอ: โจทย์ขาดส่วนหนึ่งห้ามคิดคำตอบ (true = กดแล้วถูกกันไว้ ขึ้นข้อความแล้ว)
    function gate(id) { if (gap && /^(?:equals|eq)$/.test(id)) { warnGap(); return true; } return false; }
    return { handleKey, reset: resetKb, onClick, gate, get incomplete() { return gap; }, get error() { return kbErr; }, get pending() { return buf; } };
  }
  root.CraftKeyboard = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CraftKeyboard;
})(typeof window !== 'undefined' ? window : globalThis);

/* เครื่องคิดเลข 3 หน้า (หน้าแรก · วิทยาศาสตร์ · /แอป/) ให้กดเหมือนแอป: จอ แป้น ประวัติ คีย์บอร์ด วิธีทำ เศษส่วน (ขั้น p2 · 25 Dec 2026)
 * ตรรกะการกดอยู่ใน craft-engine.js (พอร์ตจากแอป) ไฟล์นี้ทำเฉพาะ DOM · ทุกทางเข้า (คลิกปุ่ม คีย์บอร์ด) ผ่าน press() ทางเดียว */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;   // รันใน node (เทสต์) ใช้เฉพาะ CraftKeyboard
  const E = window.CraftEngine;
  if (!E || !window.CraftKeyboard) return;
  const Hk = window.KidlekHooks || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const MINUS = '−';
  const esc = Hk.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const store = Hk.store || { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
  const HKEY = { daily: 'kidlek-history', sci: 'kidlek-sci-history', math: 'kidlek-math-history' };

  // ป้ายของปุ่มฟังก์ชัน SciCraft ตามสถานะ 2nd / hyp (sci_screen.dart _portraitFunctions)
  const SCI_BASE = { sin: 'sin', cos: 'cos', tan: 'tan' };
  function sciLabel(phys, shift, hyp) {
    if (SCI_BASE[phys]) {
      const b = SCI_BASE[phys];
      if (shift && hyp) return 'a' + b + 'h';
      if (shift) return b + '⁻¹';
      if (hyp) return b + 'h';
      return b;
    }
    const sh = { log: '10ˣ', ln: 'eˣ', sq: 'x³', pow: 'ʸ√x', sqrt: '∛', fact: 'nPr', inv: 'nCr' };
    const no = { log: 'log', ln: 'ln', sq: 'x²', pow: 'xʸ', sqrt: '√', fact: 'n!', inv: '1/x' };
    return shift ? sh[phys] : no[phys];
  }
  const SCI_ARIA = {
    sin: 'ไซน์', asin: 'อินเวอร์สไซน์', sinh: 'ไฮเพอร์โบลิกไซน์', asinh: 'อินเวอร์สไฮเพอร์โบลิกไซน์',
    cos: 'โคไซน์', acos: 'อินเวอร์สโคไซน์', cosh: 'ไฮเพอร์โบลิกโคไซน์', acosh: 'อินเวอร์สไฮเพอร์โบลิกโคไซน์',
    tan: 'แทนเจนต์', atan: 'อินเวอร์สแทนเจนต์', tanh: 'ไฮเพอร์โบลิกแทนเจนต์', atanh: 'อินเวอร์สไฮเพอร์โบลิกแทนเจนต์',
    log: 'ลอการิทึมฐานสิบ', p10: 'สิบยกกำลัง', ln: 'ลอการิทึมธรรมชาติ', pe: 'e ยกกำลัง',
    sq: 'ยกกำลังสอง', cube: 'ยกกำลังสาม', pow: 'ยกกำลัง', root: 'รากที่ y ของ x', sqrt: 'รากที่สอง', cbrt: 'รากที่สาม',
    fact: 'แฟกทอเรียล', npr: 'เรียงสับเปลี่ยน nPr', inv: 'หนึ่งส่วน x', ncr: 'จัดหมู่ nCr',
  };
  const DRG_ARIA = { DEG: 'องศา', RAD: 'เรเดียน', GRAD: 'เกรเดียน' };
  const FMT_ARIA = { NORM: 'ปกติ', SCI: 'วิทยาศาสตร์', ENG: 'วิศวกรรม' };

  // ตัวช่วยวิธีทำ: ใช้ตัวคิดเดิมของเว็บ (calc-core.js) เมื่อรูปโจทย์ตรงกับที่มันอ่านได้และได้ค่าเท่ากับเครื่องใหม่
  function oldSyntax(expr) {
    let e = expr.split('×').join('*').split('÷').join('/').split(MINUS).join('-').split('π').join('pi')
      .split('√(').join('sqrt(').split('²').join('^2');
    if (/Ans|[mACPE|ʸ∛ˣ,]/.test(e)) return null;
    if (!/^(?:[0-9.+\-*/()%^! ]|sin|cos|tan|log|ln|sqrt|pi|e)+$/.test(e)) return null;
    const open = (e.match(/\(/g) || []).length - (e.match(/\)/g) || []).length;
    if (open > 0) e += ')'.repeat(open);
    return e;
  }
  function stepsFor(page) {
    const C = window.KidlekCore;
    if (!C || !C.evaluateWithSteps) return null;
    try {
      let raw, want, deg = false;
      if (page.kind === 'sci') {
        if (page.engine.angle === 'grad') return null;
        deg = page.engine.angle === 'deg';
        raw = page.lastExpr; want = page.result.toDouble();
      } else { raw = page.input.lastExpression; want = page.input.ans; }
      const e = oldSyntax(raw || '');
      if (!e) return null;
      const r = C.evaluateWithSteps(e, deg);
      const v = Number(r.value);
      if (!Number.isFinite(v) || Math.abs(v - want) > 1e-9 * Math.max(1, Math.abs(want))) return null;
      return r.steps || [];
    } catch (_) { return null; }
  }

  function init(form) {
    const kind = form.dataset.craft;
    const page = E.newPage(kind);
    const cc = $('.cc', form), screenEl = $('[data-cc-screen]', form), exprEl = $('[data-cc-expr]', form), resEl = $('[data-cc-res]', form);
    const exprSpan = exprEl.firstElementChild, resSpan = resEl.firstElementChild;
    const modeEl = $('[data-cc-mode]', form), memFlag = $('[data-cc-memflag]', form), toastEl = $('[data-cc-toast]', form);
    const out = $('[data-result]', form), fracBtn = $('[data-frac-toggle]', form);
    const hist = $('[data-history]', form), histList = $('[data-history-list]', form), openHist = $$('[data-cc-open-history]', form);
    const KEYS = new Map($$('[data-key]', form).map((b) => [b.dataset.key, b]));
    let history = store.get(HKEY[kind], []);
    if (!Array.isArray(history)) history = [];
    let stepKey = null, fracState = null, toastTimer = 0;
    let kb = null;   // คีย์บอร์ด (สร้างท้าย init) · ฟังก์ชันวาดจอเรียกใช้ก่อนสร้างได้
    if (toastEl) { toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); toastEl.setAttribute('aria-atomic', 'true'); }

    function paintHist() {
      histList.innerHTML = history.map((h, i) => '<li><button type="button" class="calc-hist-item" data-hist="' + i + '"><span>' + esc(h.e) + '</span> = <b>' + esc(h.r) + '</b>' + (h.m ? ' <small>' + esc(h.m) + '</small>' : '') + '</button></li>').join('');
    }
    function setHist(open) {
      hist.hidden = !open;
      openHist.forEach((b) => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
      if (open) { paintHist(); const f = $('.calc-hist-item', hist) || $('[data-cc-close-history]', hist); if (f) f.focus(); }
      else if (openHist[0]) openHist[0].focus();
    }
    function toast(msg) {
      if (!toastEl || toastEl.classList.contains('cc-toast-key')) return;   // ข้อความเตือนจากคีย์บอร์ดค้างอยู่ ห้ามถูกทับ
      toastEl.textContent = msg; toastEl.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2000);
    }

    function fit() {
      const err = resEl.classList.contains('is-err');
      screenEl.classList.toggle('is-compact', screenEl.clientHeight < 135);
      resSpan.style.fontSize = '';
      if (err) return;
      const cs = getComputedStyle(screenEl);
      const innerH = screenEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const room = innerH - exprEl.offsetHeight - 4;
      let size = 56;
      if (room > 0 && size * 1.2 > room) size = Math.max(16, Math.floor(room / 1.2));
      resSpan.style.fontSize = size + 'px';
      const avail = resEl.clientWidth, w = resSpan.scrollWidth;
      if (avail > 0 && w > avail) resSpan.style.fontSize = Math.max(10, size * avail / w) + 'px';
    }

    function paintSci() {
      const sh = page.shift, hy = page.hyp;
      ['sin', 'cos', 'tan', 'log', 'ln', 'sq', 'pow', 'sqrt', 'fact', 'inv'].forEach((phys) => {
        const b = KEYS.get(phys), t = sciLabel(phys, sh, hy), id = page.resolve(phys);
        if (b.textContent !== t) b.textContent = t;
        const a = SCI_ARIA[id] || t;
        if (b.getAttribute('aria-label') !== a) b.setAttribute('aria-label', a);
      });
      [['shift', sh], ['hyp', hy]].forEach(([k, on]) => { const b = KEYS.get(k); b.classList.toggle('cc-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      const d = KEYS.get('drg'), f = KEYS.get('fmt');
      d.textContent = page.angleLabel; d.setAttribute('aria-label', 'หน่วยมุม ' + page.angleLabel + ' (' + DRG_ARIA[page.angleLabel] + ') กดเพื่อเปลี่ยน');
      f.textContent = page.formatLabel; f.setAttribute('aria-label', 'รูปแบบตัวเลข ' + page.formatLabel + ' (' + FMT_ARIA[page.formatLabel] + ') กดเพื่อเปลี่ยน');
      if (modeEl) { modeEl.textContent = page.angleLabel; modeEl.setAttribute('aria-label', 'หน่วยมุม ' + page.angleLabel + ' (' + DRG_ARIA[page.angleLabel] + ')'); }
      if (memFlag) memFlag.hidden = !page.memoryOn;
    }

    function paintOut() {
      if (!page.justEvaluated || page.error || (kb && kb.incomplete)) { out.hidden = true; if (fracBtn) fracBtn.hidden = true; stepKey = null; fracState = null; return; }
      const res = page.resultText;
      const key = (kind === 'sci' ? page.lastExpr : page.input.lastExpression) + '|' + res + '|' + (kind === 'sci' ? page.engine.angle : '');
      if (key === stepKey) return;
      stepKey = key;
      let steps = stepsFor(page);
      // วิธีทำใช้ตัวคิดเดิมที่เก็บเลขเต็มทุกหลัก แต่เครื่องแสดงผลใหญ่เป็นรูป e: ไม่แสดงขั้นที่ขัดกับจอ
      if (steps && (/e[−-]?\d/.test(res) || steps.some((t) => /\d{13,}/.test(String(t))))) steps = null;
      const html = '<strong>คำตอบ = ' + esc(res) + '</strong>' + (steps && steps.length && Hk.stepsHtml ? Hk.stepsHtml(steps) : '');
      if (Hk.show) Hk.show(out, html); else { out.hidden = false; out.innerHTML = html; }
      if (fracBtn) {
        const ft = window.P2bTools && window.P2bTools.toFractionText(page.result.toDouble());
        fracState = ft ? { f: ft.text + (ft.mixed ? ' = ' + ft.mixed : ''), d: res, frac: false } : null;
        fracBtn.hidden = !ft; fracBtn.textContent = 'แสดงเป็นเศษส่วน';
      }
    }

    function render() {
      const s = page.snap();
      const err = s.error !== '';
      exprSpan.textContent = s.expression;
      resEl.classList.toggle('is-err', err);
      // โจทย์ที่ขาดส่วนที่หน้านี้ไม่รองรับ: ช่องผลลัพธ์สดต้องไม่โชว์คำตอบของโจทย์ที่ขาด
      const gapNow = !err && kb && kb.incomplete;
      resSpan.textContent = err ? s.error : gapNow ? '' : s.result;
      resEl.setAttribute('aria-label', err ? s.error : 'ผลลัพธ์ ' + ((gapNow ? '' : s.result) || 'ยังไม่มี') + ' แตะเพื่อคัดลอก');
      if (kind === 'sci') paintSci();
      paintOut();
      fit();
    }

    function press(id) {
      try { page.press(id); } catch (e) { return; }
      if (page.history) {
        history.unshift(page.history); history = history.slice(0, 20); store.set(HKEY[kind], history);
        if (!hist.hidden) paintHist();
      }
      render();
    }

    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (b && form.contains(b)) { if (kb && kb.gate(b.dataset.key)) return; press(b.dataset.key); return; }
      if (e.target.closest('[data-cc-open-history]')) { setHist(hist.hidden); return; }
      if (e.target.closest('[data-cc-close-history]')) { setHist(false); return; }
      const h = e.target.closest('[data-hist]');
      if (h) { const it = history[Number(h.dataset.hist)]; if (it) { page.useValue(it.r); setHist(false); render(); } return; }
      if (e.target.closest('[data-history-clear]')) { history = []; store.set(HKEY[kind], history); paintHist(); }
    });

    function copy() {
      if (resEl.classList.contains('is-err') || (kb && kb.incomplete)) return;
      const t = page.copyText;
      if (!t) return;
      const done = () => toast('คัดลอกผลลัพธ์แล้ว'), bad = () => toast('คัดลอกไม่ได้ เลือกข้อความเอง');
      try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(done, bad); return; } } catch (_) {}
      try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); ok ? done() : bad(); } catch (_) { bad(); }
    }
    resEl.addEventListener('click', copy);
    resEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); copy(); } });

    if (fracBtn) fracBtn.addEventListener('click', () => {
      if (!fracState) return;
      fracState.frac = !fracState.frac;
      const s = $('strong', out);
      if (s) s.textContent = 'คำตอบ = ' + (fracState.frac ? fracState.f : fracState.d);
      fracBtn.textContent = fracState.frac ? 'แสดงเป็นทศนิยม' : 'แสดงเป็นเศษส่วน';
    });

    // ---- คีย์บอร์ดคอม: ตรรกะอยู่ใน CraftKeyboard (ข้างบน) ไฟล์นี้ต่อกับ DOM: ข้อความค้างใน [data-cc-toast] ----
    function stickyMsg(msg) {
      if (!toastEl) return;
      clearTimeout(toastTimer); toastTimer = 0;
      toastEl.classList.add('cc-toast-key'); toastEl.textContent = msg; toastEl.hidden = false;
    }
    function hideSticky() { if (toastEl) { toastEl.classList.remove('cc-toast-key'); toastEl.hidden = true; } }
    kb = window.CraftKeyboard.create({ kind, page, KEYS, press, ui: { sticky: stickyMsg, hide: hideSticky, changed: () => render() } });
    // คลิกปุ่มบนจอ = ผู้ใช้แก้เอง: ปิดข้อความ/คำที่ค้าง (ดักก่อน listener กดปุ่ม)
    form.addEventListener('click', (e) => kb.onClick(e.target), true);

    const IGNORED = /^(?:Tab|Shift|Control|Alt|Meta|AltGraph|CapsLock|NumLock|ScrollLock|Dead|Process|Unidentified|Compose|ContextMenu|Pause|PrintScreen|Insert|Home|End|PageUp|PageDown|Arrow\w+|F\d{1,2}|Spacebar)$/;
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target, kk = e.key;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (!hist.hidden) { if (kk === 'Escape') { e.preventDefault(); setHist(false); } return; }
      if (kk === ' ' || IGNORED.test(kk)) return;
      if (t && t.tagName === 'BUTTON' && kk === 'Enter' && form.contains(t) && t.closest('[data-key]')) {
        if (KEYS.has('equals') || KEYS.has('eq')) { e.preventDefault(); kb.handleKey('Enter'); return; }
      }
      if (t && t.tagName === 'BUTTON' && kk === 'Enter') return;
      if (t && t.tagName === 'A' && kk === 'Enter') return;
      if (t && t.getAttribute && t.getAttribute('role') === 'button' && kk === 'Enter') return;
      if (!(Array.from(kk).length === 1 || kk === 'Enter' || kk === 'Backspace' || kk === 'Escape' || kk === 'Delete')) return;
      e.preventDefault();
      kb.handleKey(kk);
    });

    // มือถือ: ความสูงตัวเครื่อง = จอ − ส่วนที่อยู่เหนือตัวเครื่อง − แบนเนอร์ (วัดจริง ไม่เดา) เพื่อให้เห็นถึงปุ่มล่างสุดโดยไม่ต้องเลื่อนจอ
    const mq = window.matchMedia ? window.matchMedia('(max-width:719px)') : null;
    function measure() {
      if (!mq || !mq.matches) { form.style.removeProperty('--rsv'); return; }
      const bn = parseFloat(getComputedStyle(form).getPropertyValue('--bn')) || 0;
      const top = form.getBoundingClientRect().top + (window.pageYOffset || 0);
      form.style.setProperty('--rsv', Math.ceil(top + bn + 6) + 'px');
    }
    measure();
    window.addEventListener('resize', () => { measure(); fit(); });
    window.addEventListener('load', () => { measure(); fit(); });
    if (window.ResizeObserver) { new ResizeObserver(() => { measure(); }).observe(document.body); new ResizeObserver(() => fit()).observe(screenEl); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    form.addEventListener('submit', (e) => e.preventDefault());
    paintHist();
    render();
    form.dataset.ready = '1';
  }
  $$('form[data-craft]').forEach(init);
})();
